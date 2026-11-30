from datetime import date, timedelta
from functools import wraps
import hmac
import os

from flask import Blueprint, jsonify, request
from sqlalchemy.exc import IntegrityError

from app import ai_service, db
from app.models import Expense, Project, Risk, Task, UserSettings, WeeklyWorkout

api_bp = Blueprint("api", __name__)


def current_week_start():
    """Return the Monday (YYYY-MM-DD) of the current week."""
    today = date.today()
    monday = today - timedelta(days=today.weekday())
    return monday.isoformat()


def current_month_ref():
    """Return the current month reference (YYYY-MM)."""
    return date.today().strftime("%Y-%m")


def require_token(fn):
    """Require Bearer API_TOKEN authentication, skipping OPTIONS preflight."""

    @wraps(fn)
    def wrapper(*args, **kwargs):
        if request.method == "OPTIONS":
            return "", 204

        expected_token = os.getenv("API_TOKEN")
        auth_header = request.headers.get("Authorization", "")
        scheme, _, provided_token = auth_header.partition(" ")

        if (
            not expected_token
            or scheme.lower() != "bearer"
            or not provided_token
            or not hmac.compare_digest(provided_token, expected_token)
        ):
            return jsonify({"error": "Unauthorized"}), 401

        return fn(*args, **kwargs)

    return wrapper


def get_json_payload():
    """Return parsed JSON object or (None, error_response)."""
    data = request.get_json(silent=True)
    if data is None:
        return {}, None
    if not isinstance(data, dict):
        return None, (jsonify({"error": "Corpo JSON inválido."}), 400)
    return data, None


def count_active_projects():
    """Return the number of projects currently in ACTIVE status."""
    return (
        db.session.scalar(
            db.select(db.func.count(Project.id)).where(Project.status == "ACTIVE")
        )
        or 0
    )


def count_sprint_tasks():
    """Return the number of tasks marked for the weekly sprint."""
    return (
        db.session.scalar(
            db.select(db.func.count(Task.id)).where(Task.in_weekly_sprint.is_(True))
        )
        or 0
    )


def get_or_create_settings():
    """Fetch UserSettings(id=1), creating it with defaults if absent."""
    settings = db.session.get(UserSettings, 1)
    if settings is None:
        settings = UserSettings(
            id=1,
            monthly_budget_limit=150.0,
            next_experience="Pedal em Morretes",
        )
        db.session.add(settings)
        try:
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            settings = db.session.get(UserSettings, 1)
    return settings


def get_or_create_workout(week_start):
    """Fetch WeeklyWorkout for week_start, creating zeroed record if absent."""
    workout = db.session.execute(
        db.select(WeeklyWorkout).where(WeeklyWorkout.week_start == week_start)
    ).scalar_one_or_none()
    if workout is None:
        workout = WeeklyWorkout(
            week_start=week_start,
            gym_sessions=0,
            athletics_done=False,
        )
        db.session.add(workout)
        try:
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            workout = db.session.execute(
                db.select(WeeklyWorkout).where(WeeklyWorkout.week_start == week_start)
            ).scalar_one()
    return workout


def parse_non_empty_str(value):
    """Return stripped string if valid and non-empty, else None."""
    if not isinstance(value, str):
        return None
    stripped = value.strip()
    return stripped if stripped else None


@api_bp.route("/health", methods=["GET"])
def health_check():
    """Return public service health status."""
    return jsonify({"app": "SprintiLife", "status": "ok"}), 200


def build_dashboard_snapshot(week_start, month_ref):
    """Collect the consolidated dashboard state for a given week and month."""
    settings = get_or_create_settings()

    active_projects = (
        db.session.execute(
            db.select(Project)
            .where(Project.status == "ACTIVE")
            .order_by(Project.id.asc())
        )
        .scalars()
        .all()
    )
    hibernation_projects = (
        db.session.execute(
            db.select(Project)
            .where(Project.status == "HIBERNATION")
            .order_by(Project.id.asc())
        )
        .scalars()
        .all()
    )
    sprint_tasks = (
        db.session.execute(
            db.select(Task)
            .join(Project, Task.project_id == Project.id)
            .where(Task.in_weekly_sprint.is_(True), Project.status == "ACTIVE")
            .order_by(Task.position.asc(), Task.id.asc())
        )
        .scalars()
        .all()
    )
    workout = get_or_create_workout(week_start)
    expenses = (
        db.session.execute(
            db.select(Expense)
            .where(Expense.month_ref == month_ref)
            .order_by(Expense.created_at.desc(), Expense.id.desc())
        )
        .scalars()
        .all()
    )
    total_expenses = round(sum(expense.amount for expense in expenses), 2)

    return {
        "settings": settings.to_dict(),
        "active_projects": [p.to_dict() for p in active_projects],
        "hibernation_projects": [p.to_dict() for p in hibernation_projects],
        "sprint_tasks": [t.to_dict() for t in sprint_tasks],
        "workout": workout.to_dict(),
        "expenses": [e.to_dict() for e in expenses],
        "total_expenses": total_expenses,
    }


@api_bp.route("/dashboard", methods=["GET"])
@require_token
def get_dashboard():
    """Return consolidated dashboard payload for a given week and month."""
    week_start = request.args.get("week_start") or current_week_start()
    month_ref = request.args.get("month_ref") or current_month_ref()
    return jsonify(build_dashboard_snapshot(week_start, month_ref)), 200


@api_bp.route("/projects", methods=["POST"])
@require_token
def create_project():
    """Create a new project enforcing the WIP <= 3 active project limit."""
    data, err = get_json_payload()
    if err:
        return err

    title = parse_non_empty_str(data.get("title"))
    area = parse_non_empty_str(data.get("area"))
    if not title or not area:
        return jsonify({"error": "Campos 'title' e 'area' são obrigatórios."}), 400

    status = data.get("status", "HIBERNATION")
    if status not in Project.VALID_STATUSES:
        return jsonify({"error": "Status de projeto inválido."}), 400

    if status == "ACTIVE" and count_active_projects() >= 3:
        return jsonify({"error": "Limite de 3 projetos ativos (WIP) atingido."}), 400

    project = Project(
        title=title,
        area=area,
        status=status,
        charter_goal=data.get("charter_goal"),
        charter_deadline=data.get("charter_deadline"),
        charter_dod=data.get("charter_dod"),
    )
    db.session.add(project)
    db.session.commit()

    return jsonify(project.to_dict()), 201


@api_bp.route("/projects/<int:project_id>", methods=["PATCH"])
@require_token
def update_project(project_id):
    """Update a project and enforce the WIP <= 3 limit when activating."""
    project = db.session.get(Project, project_id)
    if project is None:
        return jsonify({"error": "Projeto não encontrado."}), 404

    data, err = get_json_payload()
    if err:
        return err

    if "status" in data:
        new_status = data["status"]
        if new_status not in Project.VALID_STATUSES:
            return jsonify({"error": "Status de projeto inválido."}), 400
        if (
            new_status == "ACTIVE"
            and project.status != "ACTIVE"
            and count_active_projects() >= 3
        ):
            return (
                jsonify({"error": "Limite de 3 projetos ativos (WIP) atingido."}),
                400,
            )
        project.status = new_status

    if "title" in data:
        title = parse_non_empty_str(data["title"])
        if not title:
            return jsonify({"error": "Campo 'title' não pode ser vazio."}), 400
        project.title = title

    if "area" in data:
        area = parse_non_empty_str(data["area"])
        if not area:
            return jsonify({"error": "Campo 'area' não pode ser vazio."}), 400
        project.area = area

    for field in ("charter_goal", "charter_deadline", "charter_dod"):
        if field in data:
            setattr(project, field, data[field])

    db.session.commit()
    return jsonify(project.to_dict()), 200


@api_bp.route("/projects/<int:project_id>", methods=["DELETE"])
@require_token
def delete_project(project_id):
    """Delete a project and its cascading tasks and risks."""
    project = db.session.get(Project, project_id)
    if project is None:
        return jsonify({"error": "Projeto não encontrado."}), 404

    db.session.delete(project)
    db.session.commit()
    return jsonify({"deleted": True, "id": project_id}), 200


@api_bp.route("/projects/<int:project_id>/tasks", methods=["POST"])
@require_token
def create_task(project_id):
    """Create a task under a project, enforcing the 5-task weekly sprint cap."""
    project = db.session.get(Project, project_id)
    if project is None:
        return jsonify({"error": "Projeto não encontrado."}), 404

    data, err = get_json_payload()
    if err:
        return err

    title = parse_non_empty_str(data.get("title"))
    if not title:
        return jsonify({"error": "Campo 'title' é obrigatório."}), 400

    in_weekly_sprint = bool(data.get("in_weekly_sprint", False))
    if in_weekly_sprint and count_sprint_tasks() >= 5:
        return jsonify({"error": "Máximo de 5 tarefas na Sprint semanal."}), 400

    estimated_hours = data.get("estimated_hours", 1.0)
    if isinstance(estimated_hours, bool) or not isinstance(
        estimated_hours, (int, float)
    ):
        return jsonify({"error": "Campo 'estimated_hours' inválido."}), 400
    if float(estimated_hours) < 0:
        return jsonify({"error": "Campo 'estimated_hours' não pode ser negativo."}), 400

    position = data.get("position", len(project.tasks))
    if isinstance(position, bool) or not isinstance(position, int):
        return jsonify({"error": "Campo 'position' inválido."}), 400

    task = Task(
        project_id=project.id,
        title=title,
        estimated_hours=float(estimated_hours),
        is_done=bool(data.get("is_done", False)),
        in_weekly_sprint=in_weekly_sprint,
        position=position,
    )
    db.session.add(task)
    db.session.commit()

    return jsonify(task.to_dict()), 201


@api_bp.route("/tasks/<int:task_id>", methods=["PATCH"])
@require_token
def update_task(task_id):
    """Update task properties, enforcing the 5-task weekly sprint cap."""
    task = db.session.get(Task, task_id)
    if task is None:
        return jsonify({"error": "Tarefa não encontrada."}), 404

    data, err = get_json_payload()
    if err:
        return err

    if "in_weekly_sprint" in data:
        new_sprint = bool(data["in_weekly_sprint"])
        if new_sprint and not task.in_weekly_sprint and count_sprint_tasks() >= 5:
            return jsonify({"error": "Máximo de 5 tarefas na Sprint semanal."}), 400
        task.in_weekly_sprint = new_sprint

    if "title" in data:
        title = parse_non_empty_str(data["title"])
        if not title:
            return jsonify({"error": "Campo 'title' não pode ser vazio."}), 400
        task.title = title

    if "estimated_hours" in data:
        estimated_hours = data["estimated_hours"]
        if isinstance(estimated_hours, bool) or not isinstance(
            estimated_hours, (int, float)
        ):
            return jsonify({"error": "Campo 'estimated_hours' inválido."}), 400
        if float(estimated_hours) < 0:
            return (
                jsonify({"error": "Campo 'estimated_hours' não pode ser negativo."}),
                400,
            )
        task.estimated_hours = float(estimated_hours)

    if "is_done" in data:
        task.is_done = bool(data["is_done"])

    if "position" in data:
        position = data["position"]
        if isinstance(position, bool) or not isinstance(position, int):
            return jsonify({"error": "Campo 'position' inválido."}), 400
        task.position = position

    db.session.commit()
    return jsonify(task.to_dict()), 200


@api_bp.route("/tasks/<int:task_id>", methods=["DELETE"])
@require_token
def delete_task(task_id):
    """Delete a task."""
    task = db.session.get(Task, task_id)
    if task is None:
        return jsonify({"error": "Tarefa não encontrada."}), 404

    db.session.delete(task)
    db.session.commit()
    return jsonify({"deleted": True, "id": task_id}), 200


@api_bp.route("/projects/<int:project_id>/risks", methods=["POST"])
@require_token
def create_risk(project_id):
    """Add a risk and mitigation plan to a project."""
    project = db.session.get(Project, project_id)
    if project is None:
        return jsonify({"error": "Projeto não encontrado."}), 404

    data, err = get_json_payload()
    if err:
        return err

    description = parse_non_empty_str(data.get("description"))
    mitigation_plan = parse_non_empty_str(data.get("mitigation_plan"))
    if not description or not mitigation_plan:
        return (
            jsonify(
                {"error": "Campos 'description' e 'mitigation_plan' são obrigatórios."}
            ),
            400,
        )

    risk = Risk(
        project_id=project.id,
        description=description,
        mitigation_plan=mitigation_plan,
    )
    db.session.add(risk)
    db.session.commit()

    return jsonify(risk.to_dict()), 201


@api_bp.route("/risks/<int:risk_id>", methods=["DELETE"])
@require_token
def delete_risk(risk_id):
    """Delete a risk."""
    risk = db.session.get(Risk, risk_id)
    if risk is None:
        return jsonify({"error": "Risco não encontrado."}), 404

    db.session.delete(risk)
    db.session.commit()
    return jsonify({"deleted": True, "id": risk_id}), 200


@api_bp.route("/workouts/current", methods=["PUT"])
@require_token
def update_current_workout():
    """Create or update weekly workout metrics for week_start."""
    data, err = get_json_payload()
    if err:
        return err

    week_start = parse_non_empty_str(data.get("week_start")) or current_week_start()
    workout = get_or_create_workout(week_start)

    if "gym_sessions" in data:
        gym_sessions = data["gym_sessions"]
        if (
            isinstance(gym_sessions, bool)
            or not isinstance(gym_sessions, int)
            or not (0 <= gym_sessions <= 4)
        ):
            return (
                jsonify({"error": "Campo 'gym_sessions' deve ser inteiro entre 0 e 4."}),
                400,
            )
        workout.gym_sessions = gym_sessions

    if "athletics_done" in data:
        if not isinstance(data["athletics_done"], bool):
            return jsonify({"error": "Campo 'athletics_done' deve ser booleano."}), 400
        workout.athletics_done = data["athletics_done"]

    db.session.commit()
    return jsonify(workout.to_dict()), 200


@api_bp.route("/expenses", methods=["POST"])
@require_token
def create_expense():
    """Record a new monthly expense."""
    data, err = get_json_payload()
    if err:
        return err

    description = parse_non_empty_str(data.get("description"))
    amount = data.get("amount")
    if not description:
        return jsonify({"error": "Campo 'description' é obrigatório."}), 400
    if isinstance(amount, bool) or not isinstance(amount, (int, float)) or float(amount) < 0:
        return jsonify({"error": "Campo 'amount' deve ser numérico não negativo."}), 400

    month_ref = parse_non_empty_str(data.get("month_ref")) or current_month_ref()

    expense = Expense(
        month_ref=month_ref,
        description=description,
        amount=float(amount),
    )
    db.session.add(expense)
    db.session.commit()

    return jsonify(expense.to_dict()), 201


@api_bp.route("/expenses/<int:expense_id>", methods=["DELETE"])
@require_token
def delete_expense(expense_id):
    """Delete an expense."""
    expense = db.session.get(Expense, expense_id)
    if expense is None:
        return jsonify({"error": "Gasto não encontrado."}), 404

    db.session.delete(expense)
    db.session.commit()
    return jsonify({"deleted": True, "id": expense_id}), 200


@api_bp.route("/settings", methods=["PATCH"])
@require_token
def update_settings():
    """Update UserSettings(id=1) budget limit and next experience."""
    settings = get_or_create_settings()
    data, err = get_json_payload()
    if err:
        return err

    if "monthly_budget_limit" in data:
        limit = data["monthly_budget_limit"]
        if isinstance(limit, bool) or not isinstance(limit, (int, float)) or float(limit) < 0:
            return (
                jsonify(
                    {"error": "Campo 'monthly_budget_limit' deve ser numérico não negativo."}
                ),
                400,
            )
        settings.monthly_budget_limit = float(limit)

    if "next_experience" in data:
        next_exp = parse_non_empty_str(data["next_experience"])
        if not next_exp:
            return jsonify({"error": "Campo 'next_experience' não pode ser vazio."}), 400
        settings.next_experience = next_exp

    db.session.commit()
    return jsonify(settings.to_dict()), 200


@api_bp.route("/seed", methods=["POST"])
@require_token
def seed_database():
    """Idempotently populate initial active and hibernation projects if DB is empty."""
    if db.session.execute(db.select(Project.id)).first() is not None:
        return jsonify({"seeded": False, "message": "Banco já possui projetos."}), 200

    initial_projects = [
        {
            "title": "Conseguir Estágio em Tech",
            "area": "Carreira",
            "status": "ACTIVE",
            "charter_goal": "Garantir vaga de estágio em desenvolvimento de software.",
            "charter_deadline": "2027-03-31",
            "charter_dod": "Currículo atualizado, portfólio publicado e 3+ processos seletivos ativos.",
            "tasks": [
                {
                    "title": "Atualizar currículo e LinkedIn com projetos recentes",
                    "estimated_hours": 2.0,
                    "in_weekly_sprint": True,
                },
                {
                    "title": "Aplicar para 10 vagas de estágio em backend/fullstack",
                    "estimated_hours": 3.0,
                    "in_weekly_sprint": True,
                },
                {
                    "title": "Revisar algoritmos e estruturas de dados (5 exercícios)",
                    "estimated_hours": 2.5,
                    "in_weekly_sprint": False,
                },
            ],
            "risks": [
                {
                    "description": "Pouco retorno nas candidaturas iniciais",
                    "mitigation_plan": "Personalizar currículo por vaga e buscar indicações no LinkedIn.",
                }
            ],
        },
        {
            "title": "Site da Loja dos Pais",
            "area": "Projetos",
            "status": "ACTIVE",
            "charter_goal": "Colocar no ar o catálogo online e contato da loja da família.",
            "charter_deadline": "2027-02-15",
            "charter_dod": "Site responsivo publicado com catálogo, WhatsApp e domínio configurado.",
            "tasks": [
                {
                    "title": "Levantar fotos e preços dos produtos principais",
                    "estimated_hours": 2.0,
                    "in_weekly_sprint": True,
                },
                {
                    "title": "Construir landing page responsiva com catálogo",
                    "estimated_hours": 4.0,
                    "in_weekly_sprint": True,
                },
                {
                    "title": "Configurar deploy e botão de pedido via WhatsApp",
                    "estimated_hours": 1.5,
                    "in_weekly_sprint": False,
                },
            ],
            "risks": [
                {
                    "description": "Atraso no envio das fotos e descrições dos produtos",
                    "mitigation_plan": "Agendar sessão rápida de fotos na loja no fim de semana.",
                }
            ],
        },
        {
            "title": "Projeto Prático de Agentes de IA",
            "area": "Estudos",
            "status": "ACTIVE",
            "charter_goal": "Construir e documentar um agente funcional com Google GenAI SDK.",
            "charter_deadline": "2027-02-28",
            "charter_dod": "Repositório no GitHub com agente funcional, testes e README demonstrativo.",
            "tasks": [
                {
                    "title": "Integrar tool calling e schema estruturado com google-genai",
                    "estimated_hours": 3.0,
                    "in_weekly_sprint": True,
                },
                {
                    "title": "Escrever testes automatizados para o fluxo do agente",
                    "estimated_hours": 2.0,
                    "in_weekly_sprint": False,
                },
            ],
            "risks": [
                {
                    "description": "Escopo crescer além do MVP planejado",
                    "mitigation_plan": "Limitar o MVP a um único caso de uso bem testado.",
                }
            ],
        },
        {
            "title": "Estudar Alemão",
            "area": "Idiomas",
            "status": "HIBERNATION",
            "charter_goal": "Atingir nível A1 sólido em alemão.",
            "charter_deadline": None,
            "charter_dod": "Concluir módulo A1 e praticar conversação básica.",
            "tasks": [],
            "risks": [],
        },
        {
            "title": "Mochilão Econômico",
            "area": "Viagens",
            "status": "HIBERNATION",
            "charter_goal": "Planejar roteiro e orçamento enxuto para viagem de férias.",
            "charter_deadline": None,
            "charter_dod": "Roteiro fechado com passagens, hospedagens e teto de gastos.",
            "tasks": [],
            "risks": [],
        },
        {
            "title": "Acampar no cume de montanha",
            "area": "Aventura",
            "status": "HIBERNATION",
            "charter_goal": "Realizar trilha com pernoite em cume com segurança.",
            "charter_deadline": None,
            "charter_dod": "Checklist de equipamentos completo e trilha concluída.",
            "tasks": [],
            "risks": [],
        },
    ]

    for proj_data in initial_projects:
        project = Project(
            title=proj_data["title"],
            area=proj_data["area"],
            status=proj_data["status"],
            charter_goal=proj_data["charter_goal"],
            charter_deadline=proj_data["charter_deadline"],
            charter_dod=proj_data["charter_dod"],
        )
        for idx, task_data in enumerate(proj_data["tasks"]):
            project.tasks.append(
                Task(
                    title=task_data["title"],
                    estimated_hours=task_data["estimated_hours"],
                    is_done=False,
                    in_weekly_sprint=task_data["in_weekly_sprint"],
                    position=idx,
                )
            )
        for risk_data in proj_data["risks"]:
            project.risks.append(
                Risk(
                    description=risk_data["description"],
                    mitigation_plan=risk_data["mitigation_plan"],
                )
            )
        db.session.add(project)

    db.session.commit()
    return jsonify({"seeded": True, "projects_created": len(initial_projects)}), 201


@api_bp.route("/ai/decompose", methods=["POST"])
@require_token
def ai_decompose():
    """Decompose an idea into a lean PMBOK blueprint and optionally save it."""
    data, err = get_json_payload()
    if err:
        return err

    idea = parse_non_empty_str(data.get("idea"))
    if not idea:
        return jsonify({"error": "Campo 'idea' é obrigatório."}), 400

    if "area" in data:
        area = parse_non_empty_str(data.get("area"))
        if not area:
            return jsonify({"error": "Campo 'area' não pode ser vazio."}), 400
    else:
        area = "Geral"

    save = bool(data.get("save", False))
    blueprint = ai_service.decompose_idea(idea, area)

    if not save:
        return jsonify(blueprint), 200

    status = "ACTIVE" if count_active_projects() < 3 else "HIBERNATION"
    project_title = parse_non_empty_str(blueprint.get("title")) or idea[:80]

    project = Project(
        title=project_title,
        area=area,
        status=status,
        charter_goal=blueprint.get("charter_goal"),
        charter_deadline=blueprint.get("charter_deadline"),
        charter_dod=blueprint.get("charter_dod"),
    )

    for idx, task_data in enumerate(blueprint.get("tasks") or []):
        task_title = parse_non_empty_str(task_data.get("title"))
        if not task_title:
            continue
        project.tasks.append(
            Task(
                title=task_title,
                estimated_hours=float(task_data.get("estimated_hours", 1.0)),
                is_done=False,
                in_weekly_sprint=False,
                position=idx,
            )
        )

    for risk_data in blueprint.get("risks") or []:
        description = parse_non_empty_str(risk_data.get("description"))
        mitigation_plan = parse_non_empty_str(risk_data.get("mitigation_plan"))
        if not description or not mitigation_plan:
            continue
        project.risks.append(
            Risk(
                description=description,
                mitigation_plan=mitigation_plan,
            )
        )

    db.session.add(project)
    db.session.commit()
    return jsonify(project.to_dict()), 201


@api_bp.route("/ai/review", methods=["GET"])
@require_token
def ai_review():
    """Generate a weekly PMO review from the current consolidated dashboard."""
    week_start = request.args.get("week_start") or current_week_start()
    month_ref = request.args.get("month_ref") or current_month_ref()
    snapshot = build_dashboard_snapshot(week_start, month_ref)
    review = ai_service.generate_weekly_review(snapshot)
    return jsonify(review), 200
