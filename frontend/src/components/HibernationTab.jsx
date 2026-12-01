import { useState } from "react";
import { AlertCircle, ArrowUpRight, Trash2, X } from "lucide-react";

export default function HibernationTab({
  projects = [],
  onPromoteProject,
  onDeleteProject,
}) {
  const [promoteError, setPromoteError] = useState("");
  const [busyId, setBusyId] = useState(null);

  async function handlePromote(projectId) {
    setPromoteError("");
    setBusyId(projectId);
    try {
      await onPromoteProject(projectId);
    } catch (err) {
      setPromoteError(err.message || "Não foi possível promover o projeto.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {promoteError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <div className="min-w-0 break-words">
              <p className="font-semibold">Bloqueio de Foco (WIP = 3)</p>
              <p className="text-xs opacity-90">{promoteError}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar alerta"
            onClick={() => setPromoteError("")}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-white px-6 py-12 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400">
          Sua lista de hibernação está vazia.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <article
              key={project.id}
              className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/70"
            >
              <div className="min-w-0">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    {project.area}
                  </span>
                </div>

                <h3 className="break-words text-sm font-semibold leading-snug text-zinc-900 dark:text-zinc-100">
                  {project.title}
                </h3>
                <p className="mt-1.5 break-words text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {project.charter_goal || "Ideia estacionada aguardando janela de foco."}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === project.id}
                  onClick={() => handlePromote(project.id)}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {busyId === project.id ? "Promovendo..." : "Promover para Ativo"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteProject(project.id)}
                  aria-label="Excluir projeto"
                  title="Excluir projeto"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
