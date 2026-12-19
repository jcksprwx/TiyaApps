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
    <form
      onSubmit={handleSubmit}
      className="mx-auto mt-8 flex w-full max-w-2xl items-center border border-[var(--line-strong)] bg-[var(--bg-elevated)] transition-colors focus-within:border-[var(--accent)]"
    >
      <Search className="ml-4 h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="SEARCH APPS, LANGUAGES (RUST, C++), OR PLATFORMS..."
        aria-label="Search Tiya Apps"
        className="h-12 w-full bg-transparent px-3 font-mono text-xs tracking-wide text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none sm:text-[13px]"
      />
      <kbd className="mr-2 hidden shrink-0 border border-[var(--line)] bg-[var(--bg-sunken)] px-2 py-1 font-mono text-[10px] font-medium text-[var(--text-muted)] sm:inline-block">
        CTRL K
      </kbd>
      <button
        type="submit"
        className="btn-gradient inline-flex h-12 shrink-0 items-center gap-2 px-6"
      >
        <span>Search</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </form>
  );
}
