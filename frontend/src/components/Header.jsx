import { Moon, Sun } from "lucide-react";

export default function Header({
  activeCount,
  theme,
  onToggleTheme,
  onOpenIdeaModal,
  onOpenReviewModal,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/90">
      <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-6">
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-start sm:gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-900">
              SL
            </span>
            <span className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              SprintiLife
            </span>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                activeCount >= 3
                  ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-300"
                  : "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  activeCount >= 3 ? "bg-amber-500" : "bg-emerald-500"
                }`}
              />
              {activeCount}/3 Ativos
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Alternar tema claro e escuro"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-100 sm:hidden dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
          <button
            type="button"
            onClick={onOpenIdeaModal}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-zinc-900 px-2.5 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-zinc-700 sm:px-3.5 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            ✨ Nova Ideia com IA
          </button>

          <button
            type="button"
            onClick={onOpenReviewModal}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 sm:px-3.5 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            🧠 Revisão Semanal IA
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Alternar tema claro e escuro"
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-100 sm:inline-flex dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
