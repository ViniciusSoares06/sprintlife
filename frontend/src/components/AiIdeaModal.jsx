import { useState } from "react";
import { Loader2, Sparkles, X } from "lucide-react";

const AREAS = [
  "Carreira",
  "Estudos",
  "Projetos",
  "IA & Estudos",
  "Saúde",
  "Finanças",
  "Pessoal",
  "Viagens",
];

export default function AiIdeaModal({ open, onClose, onDecomposeAndSave }) {
  const [idea, setIdea] = useState("");
  const [area, setArea] = useState("Projetos");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = idea.trim();
    if (!trimmed) return;

    setError("");
    setLoading(true);
    try {
      await onDecomposeAndSave({ idea: trimmed, area, save: true });
      setIdea("");
      onClose();
    } catch (err) {
      setError(err.message || "Falha ao gerar projeto com IA.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/60 p-3 backdrop-blur-xs sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-idea-modal-title"
        className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-500" />
            <h2
              id="ai-idea-modal-title"
              className="text-base font-semibold text-zinc-900 dark:text-zinc-100"
            >
              Nova Ideia com IA
            </h2>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Fechar modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              O Secretário PMO transforma sua ideia em Termo de Abertura,
              microtarefas na EAP e matriz de riscos.
            </p>

            {error && (
              <div className="break-words rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="idea-textarea"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Qual é a sua ideia?
              </label>
              <textarea
                id="idea-textarea"
                rows={4}
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Ex: Criar um portfólio interativo com projetos de backend Python e IA..."
                required
                disabled={loading}
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-base text-zinc-900 outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-500/20 sm:text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>

            <div>
              <label
                htmlFor="idea-area-select"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Área
              </label>
              <select
                id="idea-area-select"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                disabled={loading}
                className="min-h-[42px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base text-zinc-900 outline-none focus:border-zinc-500 focus:ring-2 focus:ring-zinc-500/20 sm:text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {AREAS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-zinc-100 px-5 py-3.5 sm:flex-row sm:justify-end dark:border-zinc-800">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !idea.trim()}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {loading ? "Gerando EAP..." : "Gerar EAP e Salvar Projeto"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
