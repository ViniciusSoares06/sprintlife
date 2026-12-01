import { useState } from "react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Plus,
  Rocket,
  ShieldAlert,
  Trash2,
} from "lucide-react";

function ActiveProjectCard({
  project,
  onUpdateProject,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onCreateRisk,
  onDeleteRisk,
}) {
  const [expanded, setExpanded] = useState(true);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskHours, setNewTaskHours] = useState("1");
  const [newRiskDesc, setNewRiskDesc] = useState("");
  const [newRiskPlan, setNewRiskPlan] = useState("");

  const tasks = project.tasks || [];
  const risks = project.risks || [];
  const doneCount = tasks.filter((t) => t.is_done).length;
  const progressPct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  async function handleAddTask(event) {
    event.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    const hours = Number(newTaskHours);
    await onCreateTask(project.id, {
      title,
      estimated_hours: Number.isNaN(hours) || hours < 0 ? 1.0 : hours,
    });
    setNewTaskTitle("");
    setNewTaskHours("1");
  }

  async function handleAddRisk(event) {
    event.preventDefault();
    const description = newRiskDesc.trim();
    const mitigationPlan = newRiskPlan.trim();
    if (!description || !mitigationPlan) return;
    await onCreateRisk(project.id, {
      description,
      mitigation_plan: mitigationPlan,
    });
    setNewRiskDesc("");
    setNewRiskPlan("");
  }

  return (
    <article className="rounded-xl border border-zinc-200 bg-white shadow-2xs dark:border-zinc-800 dark:bg-zinc-900/70">
      <div className="flex flex-col gap-3 p-4 sm:px-5 md:flex-row md:items-start md:justify-between">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex min-h-[40px] w-full min-w-0 flex-1 items-start gap-2.5 text-left"
        >
          {expanded ? (
            <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
          ) : (
            <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
          )}
          <div className="min-w-0 flex-1">
            <h3 className="break-words text-sm font-semibold leading-snug text-zinc-900 dark:text-zinc-100">
              {project.title}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {project.area}
              </span>
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-zinc-100 sm:w-36 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                {doneCount}/{tasks.length} tarefas ({progressPct}%)
              </span>
            </div>
          </div>
        </button>

        <div className="grid grid-cols-2 gap-2 md:flex md:shrink-0 md:items-center">
          <button
            type="button"
            onClick={() => onUpdateProject(project.id, { status: "COMPLETED" })}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70"
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>Concluir</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateProject(project.id, { status: "HIBERNATION" })}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-center text-xs font-medium leading-tight text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
          >
            <Archive className="h-3.5 w-3.5 shrink-0" />
            <span>Hibernar</span>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-5 border-t border-zinc-100 px-4 py-4 sm:px-5 dark:border-zinc-800">
          {/* Termo de Abertura */}
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-zinc-200/70 bg-zinc-50/70 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-950/50 md:grid-cols-3">
            <div>
              <p className="font-semibold uppercase tracking-wider text-zinc-400">
                Objetivo
              </p>
              <p className="mt-1 break-words text-zinc-700 dark:text-zinc-200">
                {project.charter_goal || "—"}
              </p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wider text-zinc-400">
                Prazo
              </p>
              <p className="mt-1 break-words text-zinc-700 dark:text-zinc-200">
                {project.charter_deadline || "Sem prazo definido"}
              </p>
            </div>
            <div>
              <p className="font-semibold uppercase tracking-wider text-zinc-400">
                Critério de Pronto (DoD)
              </p>
              <p className="mt-1 break-words text-zinc-700 dark:text-zinc-200">
                {project.charter_dod || "—"}
              </p>
            </div>
          </div>

          {/* EAP - Tarefas */}
          <div>
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              EAP (Estrutura Analítica do Projeto)
            </h4>

            {tasks.length === 0 ? (
              <p className="mb-3 text-xs text-zinc-500 dark:text-zinc-400">
                Nenhuma tarefa cadastrada neste projeto.
              </p>
            ) : (
              <ul className="mb-3 divide-y divide-zinc-100 rounded-lg border border-zinc-200/80 dark:divide-zinc-800 dark:border-zinc-800">
                {tasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex flex-col gap-2.5 px-3 py-3 text-sm md:flex-row md:items-center md:justify-between md:py-2.5"
                  >
                    <label className="flex min-h-[36px] min-w-0 flex-1 cursor-pointer items-start gap-3 py-0.5">
                      <input
                        type="checkbox"
                        checked={Boolean(task.is_done)}
                        onChange={() =>
                          onUpdateTask(task.id, { is_done: !task.is_done })
                        }
                        className="mt-0.5 h-5 w-5 shrink-0 rounded border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800"
                      />
                      <span
                        className={`min-w-0 flex-1 break-words leading-snug ${
                          task.is_done
                            ? "text-zinc-400 line-through dark:text-zinc-500"
                            : "text-zinc-800 dark:text-zinc-100"
                        }`}
                      >
                        {task.title}
                      </span>
                    </label>

                    <div className="flex flex-wrap items-center justify-between gap-2 pl-8 md:shrink-0 md:justify-end md:pl-0">
                      <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-medium tabular-nums text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-300">
                        {task.estimated_hours}h
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTask(task.id, {
                              in_weekly_sprint: !task.in_weekly_sprint,
                            })
                          }
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                            task.in_weekly_sprint
                              ? "bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
                              : "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                          }`}
                        >
                          <Rocket className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {task.in_weekly_sprint ? "Na Sprint" : "Enviar p/ Sprint"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label="Excluir tarefa"
                          title="Excluir tarefa"
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddTask} className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Adicionar nova microtarefa à EAP..."
                className="min-h-[40px] w-full flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-base text-zinc-900 outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-500/20 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={newTaskHours}
                  onChange={(e) => setNewTaskHours(e.target.value)}
                  aria-label="Horas estimadas"
                  title="Horas estimadas"
                  className="min-h-[40px] w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-base text-zinc-900 outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-500/20 sm:w-24 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-700 dark:border-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tarefa</span>
                </button>
              </div>
            </form>
          </div>

          {/* Registro de Riscos */}
          <div>
            <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <ShieldAlert className="h-3.5 w-3.5" />
              Registro de Riscos
            </h4>

            {risks.length > 0 && (
              <ul className="mb-3 space-y-2">
                {risks.map((risk) => (
                  <li
                    key={risk.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-amber-200/70 bg-amber-50/50 px-3 py-2.5 text-xs dark:border-amber-500/20 dark:bg-amber-950/20"
                  >
                    <div className="min-w-0 flex-1 space-y-1 break-words">
                      <p className="font-medium text-zinc-800 dark:text-zinc-200">
                        <AlertTriangle className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
                        {risk.description}
                      </p>
                      <p className="text-zinc-600 dark:text-zinc-400">
                        Mitigação: {risk.mitigation_plan}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteRisk(risk.id)}
                      aria-label="Remover risco"
                      title="Remover risco"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddRisk} className="grid grid-cols-1 gap-2 md:grid-cols-12">
              <input
                type="text"
                value={newRiskDesc}
                onChange={(e) => setNewRiskDesc(e.target.value)}
                placeholder="Descrição do risco..."
                className="min-h-[40px] rounded-lg border border-zinc-200 bg-white px-3 py-2 text-base text-zinc-900 outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-500/20 sm:text-sm md:col-span-5 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <input
                type="text"
                value={newRiskPlan}
                onChange={(e) => setNewRiskPlan(e.target.value)}
                placeholder="Plano de mitigação..."
                className="min-h-[40px] rounded-lg border border-zinc-200 bg-white px-3 py-2 text-base text-zinc-900 outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-500/20 sm:text-sm md:col-span-5 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <button
                type="submit"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 md:col-span-2 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Risco</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </article>
  );
}

export default function ActiveProjectsTab({
  projects = [],
  onUpdateProject,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onCreateRisk,
  onDeleteRisk,
}) {
  if (projects.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-200 bg-white px-6 py-12 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400">
        Nenhum projeto ativo no momento. Promova uma ideia da{" "}
        <span className="font-medium text-zinc-800 dark:text-zinc-200">
          Lista de Hibernação
        </span>{" "}
        ou crie uma nova com IA.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {projects.map((project) => (
        <ActiveProjectCard
          key={project.id}
          project={project}
          onUpdateProject={onUpdateProject}
          onCreateTask={onCreateTask}
          onUpdateTask={onUpdateTask}
          onDeleteTask={onDeleteTask}
          onCreateRisk={onCreateRisk}
          onDeleteRisk={onDeleteRisk}
        />
      ))}
    </div>
  );
}
