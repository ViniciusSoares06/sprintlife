import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Archive,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import Header from "./components/Header";
import DashboardTab from "./components/DashboardTab";
import ActiveProjectsTab from "./components/ActiveProjectsTab";
import HibernationTab from "./components/HibernationTab";
import AiIdeaModal from "./components/AiIdeaModal";
import AiReviewModal from "./components/AiReviewModal";
import {
  createExpense,
  createRisk,
  createTask,
  decomposeIdea,
  deleteExpense,
  deleteProject,
  deleteRisk,
  deleteTask,
  getDashboard,
  seedDatabase,
  updateProject,
  updateSettings,
  updateTask,
  updateWorkout,
} from "./services/api";
import {
  addExpenseToDashboard,
  addRiskToDashboard,
  addTaskToDashboard,
  applyProjectUpdateToDashboard,
  applySettingsToDashboard,
  patchTaskInDashboard,
  patchWorkoutInDashboard,
  removeExpenseFromDashboard,
  removeProjectFromDashboard,
  removeRiskFromDashboard,
  removeTaskFromDashboard,
} from "./utils/dashboardState";

const TABS = [
  { id: "dashboard", label: "Painel Geral", icon: LayoutDashboard },
  { id: "active", label: "Projetos Ativos", icon: FolderKanban },
  { id: "hibernation", label: "Lista de Hibernação", icon: Archive },
];

export default function App() {
  const [theme, setTheme] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("sprintilife-theme") || "light";
    }
    return "light";
  });

  const [activeTab, setActiveTab] = useState("dashboard");
  const [dashboard, setDashboard] = useState(null);
  const dashboardRef = useRef(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [seeding, setSeeding] = useState(false);

  const [ideaModalOpen, setIdeaModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  useEffect(() => {
    dashboardRef.current = dashboard;
  }, [dashboard]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("sprintilife-theme", theme);
  }, [theme]);

  const loadDashboard = useCallback(async (showColdStart = false) => {
    if (showColdStart) {
      setInitialLoading(true);
    }
    setLoadError("");
    try {
      const data = await getDashboard();
      dashboardRef.current = data;
      setDashboard(data);
    } catch (err) {
      setLoadError(
        err.message || "Não foi possível conectar ao servidor SprintiLife."
      );
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(true);
  }, [loadDashboard]);

  async function applyOptimistic(optimisticUpdater, apiCall, reconcileUpdater) {
    setActionError("");
    const previousSnapshot = dashboardRef.current;

    if (previousSnapshot) {
      const optimisticState = optimisticUpdater(previousSnapshot);
      dashboardRef.current = optimisticState;
      setDashboard(optimisticState);
    }

    try {
      const result = await apiCall();
      if (reconcileUpdater) {
        setDashboard((prev) => {
          const next = prev ? reconcileUpdater(prev, result) : prev;
          dashboardRef.current = next;
          return next;
        });
      }
    } catch (err) {
      dashboardRef.current = previousSnapshot;
      setDashboard(previousSnapshot);
      setActionError(err.message || "Ocorreu um erro ao processar a ação.");
    }
  }

  async function runPartialMutation(apiCall, stateUpdater) {
    setActionError("");
    try {
      const result = await apiCall();
      setDashboard((prev) => {
        const next = prev ? stateUpdater(prev, result) : prev;
        dashboardRef.current = next;
        return next;
      });
    } catch (err) {
      setActionError(err.message || "Ocorreu um erro ao processar a ação.");
    }
  }

  async function handleSeed() {
    setSeeding(true);
    setActionError("");
    try {
      await seedDatabase();
      await loadDashboard(false);
    } catch (err) {
      setActionError(err.message || "Falha ao popular dados iniciais.");
    } finally {
      setSeeding(false);
    }
  }

  const activeProjects = dashboard?.active_projects || [];
  const hibernationProjects = dashboard?.hibernation_projects || [];
  const isEmpty =
    Boolean(dashboard) &&
    activeProjects.length === 0 &&
    hibernationProjects.length === 0;

  return (
    <div className="min-h-screen overflow-x-hidden bg-zinc-50 text-zinc-900 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
      <Header
        activeCount={activeProjects.length}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
        onOpenIdeaModal={() => setIdeaModalOpen(true)}
        onOpenReviewModal={() => setReviewModalOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-6">
        {initialLoading && !dashboard ? (
          <div className="mx-auto mt-12 flex max-w-md flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white px-6 py-12 text-center shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <Loader2 className="mb-3 h-7 w-7 animate-spin text-zinc-500" />
            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-100">
              Conectando ao servidor (pode levar alguns segundos se estiver hibernando)...
            </p>
          </div>
        ) : loadError && !dashboard ? (
          <div className="mx-auto mt-12 max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-xs dark:border-rose-500/30 dark:bg-zinc-900">
            <AlertCircle className="mx-auto mb-3 h-7 w-7 text-rose-500" />
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Falha ao carregar o painel
            </h2>
            <p className="mt-1 break-words text-xs text-zinc-500 dark:text-zinc-400">
              {loadError}
            </p>
            <button
              type="button"
              onClick={() => loadDashboard(true)}
              className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Tentar novamente
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {actionError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span className="min-w-0 break-words">{actionError}</span>
                </div>
                <button
                  type="button"
                  aria-label="Fechar erro"
                  onClick={() => setActionError("")}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/60"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {isEmpty ? (
              <div className="mx-auto mt-8 max-w-lg rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900/60">
                <Sparkles className="mx-auto mb-3 h-7 w-7 text-indigo-500" />
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Bem-vindo ao SprintiLife
                </h2>
                <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Você ainda não possui projetos cadastrados. Popule os projetos
                  iniciais ou crie uma nova ideia com IA.
                </p>
                <div className="mt-5 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeed}
                    className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                  >
                    {seeding && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {seeding ? "Populando..." : "Popular Dados Iniciais"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIdeaModalOpen(true)}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    ✨ Nova Ideia com IA
                  </button>
                </div>
              </div>
            ) : (
              <>
                <nav
                  aria-label="Navegação principal"
                  className="grid grid-cols-3 gap-1.5 border-b border-zinc-200 pb-3 sm:flex sm:flex-wrap sm:items-center dark:border-zinc-800"
                >
                  {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isSelected = activeTab === tab.id;
                    const badge =
                      tab.id === "active"
                        ? `${activeProjects.length}/3`
                        : tab.id === "hibernation"
                        ? hibernationProjects.length
                        : null;

                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-center text-[11px] font-medium leading-tight transition sm:min-h-[38px] sm:flex-row sm:gap-2 sm:px-3.5 sm:text-xs ${
                          isSelected
                            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                            : "text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          {badge !== null && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] sm:hidden ${
                                isSelected
                                  ? "bg-white/20 text-white dark:bg-zinc-900/15 dark:text-zinc-900"
                                  : "bg-zinc-200/80 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                              }`}
                            >
                              {badge}
                            </span>
                          )}
                        </div>
                        <span>{tab.label}</span>
                        {badge !== null && (
                          <span
                            className={`hidden rounded px-1.5 py-0.5 text-[10px] sm:inline-block ${
                              isSelected
                                ? "bg-white/20 text-white dark:bg-zinc-900/15 dark:text-zinc-900"
                                : "bg-zinc-200/80 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                            }`}
                          >
                            {badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>

                {activeTab === "dashboard" && dashboard && (
                  <DashboardTab
                    dashboard={dashboard}
                    onToggleTaskDone={(task) =>
                      applyOptimistic(
                        (prev) =>
                          patchTaskInDashboard(prev, task.id, {
                            is_done: !task.is_done,
                          }),
                        () => updateTask(task.id, { is_done: !task.is_done }),
                        (prev, updated) =>
                          patchTaskInDashboard(prev, task.id, updated)
                      )
                    }
                    onRemoveFromSprint={(task) =>
                      applyOptimistic(
                        (prev) =>
                          patchTaskInDashboard(prev, task.id, {
                            in_weekly_sprint: false,
                          }),
                        () =>
                          updateTask(task.id, { in_weekly_sprint: false }),
                        (prev, updated) =>
                          patchTaskInDashboard(prev, task.id, updated)
                      )
                    }
                    onUpdateWorkout={(payload) =>
                      applyOptimistic(
                        (prev) => patchWorkoutInDashboard(prev, payload),
                        () => updateWorkout(payload),
                        (prev, updated) => patchWorkoutInDashboard(prev, updated)
                      )
                    }
                    onCreateExpense={(payload) =>
                      runPartialMutation(
                        () => createExpense(payload),
                        (prev, created) => addExpenseToDashboard(prev, created)
                      )
                    }
                    onDeleteExpense={(expenseId) =>
                      applyOptimistic(
                        (prev) => removeExpenseFromDashboard(prev, expenseId),
                        () => deleteExpense(expenseId)
                      )
                    }
                    onUpdateSettings={(payload) =>
                      runPartialMutation(
                        () => updateSettings(payload),
                        (prev, updated) => applySettingsToDashboard(prev, updated)
                      )
                    }
                  />
                )}

                {activeTab === "active" && (
                  <ActiveProjectsTab
                    projects={activeProjects}
                    onUpdateProject={(projectId, payload) =>
                      runPartialMutation(
                        () => updateProject(projectId, payload),
                        (prev, updated) =>
                          applyProjectUpdateToDashboard(prev, updated)
                      )
                    }
                    onCreateTask={(projectId, payload) =>
                      runPartialMutation(
                        () => createTask(projectId, payload),
                        (prev, created) =>
                          addTaskToDashboard(prev, projectId, created)
                      )
                    }
                    onUpdateTask={(taskId, payload) =>
                      applyOptimistic(
                        (prev) => patchTaskInDashboard(prev, taskId, payload),
                        () => updateTask(taskId, payload),
                        (prev, updated) =>
                          patchTaskInDashboard(prev, taskId, updated)
                      )
                    }
                    onDeleteTask={(taskId) =>
                      applyOptimistic(
                        (prev) => removeTaskFromDashboard(prev, taskId),
                        () => deleteTask(taskId)
                      )
                    }
                    onCreateRisk={(projectId, payload) =>
                      runPartialMutation(
                        () => createRisk(projectId, payload),
                        (prev, created) =>
                          addRiskToDashboard(prev, projectId, created)
                      )
                    }
                    onDeleteRisk={(riskId) =>
                      applyOptimistic(
                        (prev) => removeRiskFromDashboard(prev, riskId),
                        () => deleteRisk(riskId)
                      )
                    }
                  />
                )}

                {activeTab === "hibernation" && (
                  <HibernationTab
                    projects={hibernationProjects}
                    onPromoteProject={async (projectId) => {
                      const updated = await updateProject(projectId, {
                        status: "ACTIVE",
                      });
                      setDashboard((prev) => {
                        const next = prev
                          ? applyProjectUpdateToDashboard(prev, updated)
                          : prev;
                        dashboardRef.current = next;
                        return next;
                      });
                    }}
                    onDeleteProject={(projectId) =>
                      applyOptimistic(
                        (prev) => removeProjectFromDashboard(prev, projectId),
                        () => deleteProject(projectId)
                      )
                    }
                  />
                )}
              </>
            )}
          </div>
        )}
      </main>

      <AiIdeaModal
        open={ideaModalOpen}
        onClose={() => setIdeaModalOpen(false)}
        onDecomposeAndSave={async (payload) => {
          await decomposeIdea(payload);
          await loadDashboard(false);
        }}
      />

      <AiReviewModal
        open={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
      />
    </div>
  );
}
