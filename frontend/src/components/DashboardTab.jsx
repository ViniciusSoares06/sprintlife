import { useEffect, useState } from "react";
import {
  Check,
  Compass,
  Dumbbell,
  Minus,
  Pencil,
  Plus,
  Trash2,
  Wallet,
  X,
} from "lucide-react";

function formatBRL(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function DashboardTab({
  dashboard,
  onToggleTaskDone,
  onRemoveFromSprint,
  onUpdateWorkout,
  onCreateExpense,
  onDeleteExpense,
  onUpdateSettings,
}) {
  const {
    settings,
    active_projects: activeProjects = [],
    sprint_tasks: sprintTasks = [],
    workout,
    expenses = [],
    total_expenses: totalExpenses = 0,
  } = dashboard;

  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [submittingExp, setSubmittingExp] = useState(false);

  const [editingExp, setEditingExp] = useState(false);
  const [nextExperienceInput, setNextExperienceInput] = useState(
    settings?.next_experience || ""
  );
  const [savingExpPref, setSavingExpPref] = useState(false);

  useEffect(() => {
    setNextExperienceInput(settings?.next_experience || "");
  }, [settings?.next_experience]);

  const projectMap = Object.fromEntries(
    activeProjects.map((project) => [project.id, project.title])
  );

  const budgetLimit = Number(settings?.monthly_budget_limit || 150);
  const budgetPct = budgetLimit > 0 ? Math.min(100, (totalExpenses / budgetLimit) * 100) : 0;
  const overBudget = totalExpenses > budgetLimit;
  const nearBudget = !overBudget && budgetPct >= 80;

  const gymSessions = Number(workout?.gym_sessions || 0);
  const athleticsDone = Boolean(workout?.athletics_done);

  async function handleExpenseSubmit(event) {
    event.preventDefault();
    const trimmed = expDesc.trim();
    const numeric = Number(expAmount);
    if (!trimmed || Number.isNaN(numeric) || numeric < 0) return;

    setSubmittingExp(true);
    try {
      await onCreateExpense({ description: trimmed, amount: numeric });
      setExpDesc("");
      setExpAmount("");
    } finally {
      setSubmittingExp(false);
    }
  }

  async function handleSaveNextExperience(event) {
    event.preventDefault();
    const trimmed = nextExperienceInput.trim();
    if (!trimmed) return;

    setSavingExpPref(true);
    try {
      await onUpdateSettings({ next_experience: trimmed });
      setEditingExp(false);
    } finally {
      setSavingExpPref(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Sprint da Semana */}
      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/70 lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Sprint da Semana
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Foco máximo semanal para evitar sobrecarga
            </p>
          </div>
          <span className="shrink-0 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {sprintTasks.length}/5 tarefas
          </span>
        </div>

        {sprintTasks.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-200 px-4 py-8 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            Nenhuma tarefa na Sprint semanal. Envie tarefas da aba{" "}
            <span className="font-medium text-zinc-700 dark:text-zinc-200">
              Projetos Ativos
            </span>
            .
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {sprintTasks.map((task) => (
              <li
                key={task.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              >
                <label className="flex min-h-[36px] min-w-0 flex-1 cursor-pointer items-start gap-3 py-0.5">
                  <input
                    type="checkbox"
                    checked={Boolean(task.is_done)}
                    onChange={() => onToggleTaskDone(task)}
                    className="mt-0.5 h-5 w-5 shrink-0 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-500 dark:border-zinc-700 dark:bg-zinc-800"
                  />
                  <span
                    className={`min-w-0 flex-1 break-words text-sm leading-snug ${
                      task.is_done
                        ? "text-zinc-400 line-through dark:text-zinc-500"
                        : "text-zinc-800 dark:text-zinc-100"
                    }`}
                  >
                    {task.title}
                  </span>
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 pl-8 sm:shrink-0 sm:justify-end sm:pl-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {projectMap[task.project_id] && (
                      <span className="max-w-full break-words rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {projectMap[task.project_id]}
                      </span>
                    )}
                    <span className="rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-300">
                      {task.estimated_hours}h
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveFromSprint(task)}
                    title="Remover da Sprint semanal"
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Remover</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Coluna Direita: Treinos + Próxima Experiência */}
      <div className="flex flex-col gap-5 lg:col-span-5">
        {/* Rastreador de Treinos */}
        <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Rastreador de Treinos
              </h2>
            </div>
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Semana {workout?.week_start}
            </span>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200/70 bg-zinc-50/70 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/50">
              <div>
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
                  Academia
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Meta: {gymSessions}/4 sessões
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={gymSessions <= 0}
                  onClick={() =>
                    onUpdateWorkout({
                      week_start: workout?.week_start,
                      gym_sessions: Math.max(0, gymSessions - 1),
                    })
                  }
                  aria-label="Diminuir sessões de academia"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-6 text-center text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                  {gymSessions}
                </span>
                <button
                  type="button"
                  disabled={gymSessions >= 4}
                  onClick={() =>
                    onUpdateWorkout({
                      week_start: workout?.week_start,
                      gym_sessions: Math.min(4, gymSessions + 1),
                    })
                  }
                  aria-label="Aumentar sessões de academia"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((slot) => (
                <div
                  key={slot}
                  className={`h-1.5 rounded-full transition-colors ${
                    slot <= gymSessions
                      ? "bg-emerald-500"
                      : "bg-zinc-200 dark:bg-zinc-800"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                onUpdateWorkout({
                  week_start: workout?.week_start,
                  athletics_done: !athleticsDone,
                })
              }
              className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition ${
                athleticsDone
                  ? "border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-200"
                  : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800/70"
              }`}
            >
              <div>
                <p className="text-xs font-medium">Atletismo</p>
                <p className="text-[11px] opacity-75">
                  {athleticsDone ? "Concluído esta semana" : "Marcar treino semanal"}
                </p>
              </div>
              <span
                className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
                  athleticsDone ? "bg-emerald-500" : "bg-zinc-300 dark:bg-zinc-700"
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                    athleticsDone ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </span>
            </button>
          </div>
        </section>

        {/* Próxima Experiência */}
        <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/70">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Próxima Experiência
              </h2>
            </div>
            {!editingExp && (
              <button
                type="button"
                onClick={() => setEditingExp(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              >
                <Pencil className="h-3.5 w-3.5" />
                Editar
              </button>
            )}
          </div>

          {editingExp ? (
            <form
              onSubmit={handleSaveNextExperience}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <input
                type="text"
                value={nextExperienceInput}
                onChange={(e) => setNextExperienceInput(e.target.value)}
                placeholder="Ex: Pedal em Morretes"
                className="min-h-[40px] w-full flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base text-zinc-900 outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-500/20 sm:text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                <button
                  type="submit"
                  disabled={savingExpPref}
                  aria-label="Salvar"
                  title="Salvar"
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 text-xs font-medium text-white hover:bg-zinc-700 disabled:opacity-50 sm:w-10 sm:px-0 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  <Check className="h-4 w-4" />
                  <span className="sm:hidden">Salvar</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingExp(false);
                    setNextExperienceInput(settings?.next_experience || "");
                  }}
                  aria-label="Cancelar"
                  title="Cancelar"
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-100 sm:w-10 sm:px-0 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  <X className="h-4 w-4" />
                  <span className="sm:hidden">Cancelar</span>
                </button>
              </div>
            </form>
          ) : (
            <p className="break-words rounded-lg border border-zinc-200/70 bg-zinc-50/70 px-3.5 py-2.5 text-sm font-medium text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/50 dark:text-zinc-200">
              {settings?.next_experience || "Definir próxima experiência"}
            </p>
          )}
        </section>
      </div>

      {/* Termômetro Financeiro */}
      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/70 lg:col-span-12">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Termômetro Financeiro
            </h2>
          </div>
          <div className="text-xs font-medium tabular-nums">
            <span
              className={
                overBudget
                  ? "text-rose-600 dark:text-rose-400"
                  : nearBudget
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-zinc-900 dark:text-zinc-100"
              }
            >
              {formatBRL(totalExpenses)}
            </span>
            <span className="text-zinc-400"> / {formatBRL(budgetLimit)}</span>
          </div>
        </div>

        <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div
            className={`h-full rounded-full transition-all ${
              overBudget
                ? "bg-rose-500"
                : nearBudget
                ? "bg-amber-500"
                : "bg-zinc-900 dark:bg-zinc-200"
            }`}
            style={{ width: `${budgetPct}%` }}
          />
        </div>

        <form
          onSubmit={handleExpenseSubmit}
          className="mb-4 flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="text"
            value={expDesc}
            onChange={(e) => setExpDesc(e.target.value)}
            placeholder="Descrição do gasto (ex: Café, Livro...)"
            required
            className="min-h-[40px] w-full flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-base text-zinc-900 outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-500/20 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <input
            type="number"
            step="0.01"
            min="0"
            value={expAmount}
            onChange={(e) => setExpAmount(e.target.value)}
            placeholder="Valor (R$)"
            required
            className="min-h-[40px] w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-base text-zinc-900 outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-500/20 sm:w-36 sm:text-sm dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <button
            type="submit"
            disabled={submittingExp}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Plus className="h-3.5 w-3.5" />
            Lançar Gasto
          </button>
        </form>

        {expenses.length === 0 ? (
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Nenhum gasto registrado neste mês.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {expenses.map((expense) => (
              <li
                key={expense.id}
                className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0"
              >
                <span className="min-w-0 flex-1 break-words text-zinc-700 dark:text-zinc-200">
                  {expense.description}
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                    {formatBRL(expense.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(expense.id)}
                    aria-label="Excluir gasto"
                    title="Excluir gasto"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
