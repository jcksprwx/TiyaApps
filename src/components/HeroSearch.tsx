import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';

export function HeroSearch() {
  const [query, setQuery] = useState('');

  function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = query.trim();
    window.location.href = trimmed
      ? `/search?q=${encodeURIComponent(trimmed)}`
      : '/apps';
  }

  return (
    <div className="relative mx-auto mt-9 w-full max-w-2xl">
      {/* Subtle outer ambient halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-[1.35rem] bg-gradient-to-r from-indigo-500/25 via-violet-500/25 to-cyan-500/25 opacity-70 blur-lg"
      />
      <form
        onSubmit={handleSubmit}
        className="relative flex w-full items-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/95 p-2 shadow-xl backdrop-blur-xl transition-all focus-within:border-indigo-500/60"
      >
        <Search className="ml-3 h-5 w-5 shrink-0 text-indigo-500/80 dark:text-indigo-400" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search apps, features, or tools (e.g. OBS, OpenTune, LocalSend)..."
          aria-label="Search Tiya Apps"
          className="h-11 w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none sm:text-base"
        />
        <kbd className="hidden shrink-0 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-2 py-1 font-mono text-[11px] font-medium text-[var(--text-muted)] sm:inline-block">
          Ctrl K
        </kbd>
        <button
          type="submit"
          className="btn-gradient inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-5 text-sm font-semibold text-white"
        >
          <span>Search</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
