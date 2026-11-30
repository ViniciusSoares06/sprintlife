import { useEffect, useState } from "react";
import { AlertTriangle, Brain, CheckCircle2, Loader2, RefreshCw, X } from "lucide-react";
import { getWeeklyReview } from "../services/api";

export default function AiReviewModal({ open, onClose }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [review, setReview] = useState(null);

  async function fetchReview() {
    setLoading(true);
    setError("");
    try {
      const data = await getWeeklyReview();
      setReview(data);
    } catch (err) {
      setError(err.message || "Falha ao gerar revisão semanal.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) {
      fetchReview();
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-indigo-500" />
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Revisão Semanal IA
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={loading}
              onClick={fetchReview}
              title="Atualizar diagnóstico"
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-40 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Analisando projetos ativos, sprint, treinos e orçamento...
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
            {error}
          </div>
        )}

        {!loading && !error && review && (
          <div className="space-y-4">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Resumo da Semana
              </p>
              <p className="text-sm text-zinc-800 dark:text-zinc-100">
                {review.status_summary}
              </p>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Alertas
              </h3>
              {(review.alerts || []).length === 0 ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Nenhum alerta crítico identificado.
                </p>
              ) : (
                <ul className="space-y-2">
                  {review.alerts.map((alert, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200"
                    >
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                      <span>{alert}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Próximas Ações Recomendadas
              </h3>
              <ul className="space-y-2">
                {(review.next_actions || []).map((action, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/50 dark:text-zinc-200"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
