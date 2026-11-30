from unittest.mock import patch

import pytest

from app import create_app, db

AUTH_HEADERS = {"Authorization": "Bearer test-token"}


@pytest.fixture
def client(monkeypatch):
    """Provide a Flask test client backed by an isolated in-memory SQLite DB."""
    monkeypatch.setenv("API_TOKEN", "test-token")
    app = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        }
    )

    with app.test_client() as test_client:
        yield test_client

    with app.app_context():
        db.session.remove()
        db.drop_all()


def test_health_and_auth(client):
    """Public health check returns 200; protected routes require valid Bearer token."""
    health_resp = client.get("/api/health")
    assert health_resp.status_code == 200
    assert health_resp.get_json() == {"app": "SprintiLife", "status": "ok"}

    unauth_resp = client.get("/api/dashboard")
    assert unauth_resp.status_code == 401

    auth_resp = client.get("/api/dashboard", headers=AUTH_HEADERS)
    assert auth_resp.status_code == 200


def test_wip_limit_max_three_active_projects(client):
    """At most 3 ACTIVE projects are allowed via creation or promotion."""
    for idx in range(1, 4):
        resp = client.post(
            "/api/projects",
            headers=AUTH_HEADERS,
            json={"title": f"Projeto Ativo {idx}", "area": "Carreira", "status": "ACTIVE"},
        )
        assert resp.status_code == 201

    fourth_active_resp = client.post(
        "/api/projects",
        headers=AUTH_HEADERS,
        json={"title": "Projeto Ativo 4", "area": "Carreira", "status": "ACTIVE"},
    )
    assert fourth_active_resp.status_code == 400
    assert "Limite de 3 projetos ativos" in fourth_active_resp.get_json()["error"]

    hibernating_resp = client.post(
        "/api/projects",
        headers=AUTH_HEADERS,
        json={"title": "Ideia em Hibernação", "area": "Pessoal", "status": "HIBERNATION"},
    )
    assert hibernating_resp.status_code == 201
    hibernating_id = hibernating_resp.get_json()["id"]

    promote_resp = client.patch(
        f"/api/projects/{hibernating_id}",
        headers=AUTH_HEADERS,
        json={"status": "ACTIVE"},
    )
    assert promote_resp.status_code == 400
    assert "Limite de 3 projetos ativos" in promote_resp.get_json()["error"]


def test_sprint_max_five_tasks(client):
    """At most 5 tasks can be flagged in_weekly_sprint=True."""
    proj_resp = client.post(
        "/api/projects",
        headers=AUTH_HEADERS,
        json={"title": "Projeto Sprint", "area": "Estudos", "status": "ACTIVE"},
    )
    assert proj_resp.status_code == 201
    project_id = proj_resp.get_json()["id"]

    for idx in range(1, 6):
        task_resp = client.post(
            f"/api/projects/{project_id}/tasks",
            headers=AUTH_HEADERS,
            json={"title": f"Tarefa Sprint {idx}", "in_weekly_sprint": True},
        )
        assert task_resp.status_code == 201

    sixth_task_resp = client.post(
        f"/api/projects/{project_id}/tasks",
        headers=AUTH_HEADERS,
        json={"title": "Tarefa Sprint 6", "in_weekly_sprint": True},
    )
    assert sixth_task_resp.status_code == 400
    assert "Máximo de 5 tarefas na Sprint semanal" in sixth_task_resp.get_json()["error"]

    backlog_task_resp = client.post(
        f"/api/projects/{project_id}/tasks",
        headers=AUTH_HEADERS,
        json={"title": "Tarefa Backlog", "in_weekly_sprint": False},
    )
    assert backlog_task_resp.status_code == 201
    backlog_task_id = backlog_task_resp.get_json()["id"]

    promote_task_resp = client.patch(
        f"/api/tasks/{backlog_task_id}",
        headers=AUTH_HEADERS,
        json={"in_weekly_sprint": True},
    )
    assert promote_task_resp.status_code == 400
    assert "Máximo de 5 tarefas na Sprint semanal" in promote_task_resp.get_json()["error"]


def test_expenses_and_dashboard_totals(client):
    """Dashboard returns the exact sum of monthly expenses."""
    exp1 = client.post(
        "/api/expenses",
        headers=AUTH_HEADERS,
        json={"month_ref": "2026-11", "description": "Café", "amount": 18.5},
    )
    assert exp1.status_code == 201

    exp2 = client.post(
        "/api/expenses",
        headers=AUTH_HEADERS,
        json={"month_ref": "2026-11", "description": "Livro técnico", "amount": 42.25},
    )
    assert exp2.status_code == 201

    dash_resp = client.get("/api/dashboard?month_ref=2026-11", headers=AUTH_HEADERS)
    assert dash_resp.status_code == 200
    data = dash_resp.get_json()
    assert len(data["expenses"]) == 2
    assert data["total_expenses"] == pytest.approx(60.75)


def test_seed_idempotency(client):
    """Calling POST /api/seed twice populates initial projects only once."""
    first_seed = client.post("/api/seed", headers=AUTH_HEADERS)
    assert first_seed.status_code == 201
    assert first_seed.get_json()["seeded"] is True
    assert first_seed.get_json()["projects_created"] == 6

    second_seed = client.post("/api/seed", headers=AUTH_HEADERS)
    assert second_seed.status_code == 200
    assert second_seed.get_json()["seeded"] is False

    dash_resp = client.get("/api/dashboard", headers=AUTH_HEADERS)
    assert dash_resp.status_code == 200
    data = dash_resp.get_json()
    assert len(data["active_projects"]) == 3
    assert len(data["hibernation_projects"]) == 3


def test_ai_decompose_and_save(client):
    """POST /api/ai/decompose with save=True creates project, tasks, and risks."""
    mock_blueprint = {
        "title": "Bot de Estudos PMO",
        "charter_goal": "Automatizar revisões semanais de estudo.",
        "charter_deadline": "2026-12-30",
        "charter_dod": "Bot respondendo lembretes e resumos no terminal.",
        "tasks": [
            {"title": "Definir comandos principais do bot", "estimated_hours": 1.0},
            {"title": "Configurar cliente de mensagens", "estimated_hours": 1.5},
            {"title": "Implementar resumo diário de metas", "estimated_hours": 2.0},
            {"title": "Adicionar testes unitários dos fluxos", "estimated_hours": 1.0},
            {"title": "Documentar execução no README", "estimated_hours": 0.5},
        ],
        "risks": [
            {
                "description": "Excesso de integrações no escopo inicial",
                "mitigation_plan": "Focar apenas no canal principal no MVP.",
            },
            {
                "description": "Mudança na API externa",
                "mitigation_plan": "Isolar chamadas em módulo de serviço.",
            },
        ],
        "fallback": False,
    }

    with patch(
        "app.ai_service.decompose_idea", return_value=mock_blueprint
    ) as mock_decompose:
        resp = client.post(
            "/api/ai/decompose",
            headers=AUTH_HEADERS,
            json={"idea": "Criar bot de estudos", "area": "IA & Estudos", "save": True},
        )

    assert resp.status_code == 201
    created = resp.get_json()
    assert created["title"] == "Bot de Estudos PMO"
    assert created["area"] == "IA & Estudos"
    assert created["status"] == "ACTIVE"
    assert len(created["tasks"]) == 5
    assert len(created["risks"]) == 2
    mock_decompose.assert_called_once_with("Criar bot de estudos", "IA & Estudos")

    dash_resp = client.get("/api/dashboard", headers=AUTH_HEADERS)
    assert dash_resp.status_code == 200
    active = dash_resp.get_json()["active_projects"]
    assert len(active) == 1
    assert active[0]["id"] == created["id"]
    assert len(active[0]["tasks"]) == 5
    assert len(active[0]["risks"]) == 2


def test_ai_weekly_review(client):
    """GET /api/ai/review consolidates dashboard state and returns AI review fields."""
    mock_review = {
        "status_summary": "3 projetos ativos com orçamento dentro do limite.",
        "alerts": ["Faltam 2 sessões de academia na semana."],
        "next_actions": [
            "Concluir tarefa prioritária da sprint.",
            "Planejar próximos dois treinos na academia.",
            "Revisar riscos dos projetos ativos.",
        ],
        "fallback": False,
    }

    seed_resp = client.post("/api/seed", headers=AUTH_HEADERS)
    assert seed_resp.status_code == 201

    with patch(
        "app.ai_service.generate_weekly_review", return_value=mock_review
    ) as mock_gen_review:
        resp = client.get("/api/ai/review", headers=AUTH_HEADERS)

    assert resp.status_code == 200
    payload = resp.get_json()
    assert payload["status_summary"] == mock_review["status_summary"]
    assert payload["alerts"] == mock_review["alerts"]
    assert payload["next_actions"] == mock_review["next_actions"]

    mock_gen_review.assert_called_once()
    snapshot_arg = mock_gen_review.call_args[0][0]
    for expected_key in (
        "settings",
        "active_projects",
        "sprint_tasks",
        "workout",
        "expenses",
        "total_expenses",
    ):
        assert expected_key in snapshot_arg
