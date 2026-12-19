import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Clock, Search, X } from 'lucide-react';
import type { EnrichedApp } from '../utils/schema';
import { createAppFuse } from '../utils/search';
import { clearSearchHistory, getSearchHistory, pushSearchHistory } from '../utils/client-store';
import { formatNumber } from '../utils/format';

interface SearchCommandProps {
  apps: EnrichedApp[];
}

export function SearchCommand({ apps }: SearchCommandProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const fuse = useMemo(() => createAppFuse(apps), [apps]);

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) {
      return [...apps]
        .sort((a, b) => (b.stats?.stars ?? 0) - (a.stats?.stars ?? 0))
        .slice(0, 6);
    }
    return fuse.search(q).slice(0, 8).map((hit) => hit.item);
  }, [apps, fuse, query]);

  useEffect(() => {
    setHistory(getSearchHistory());
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onOpenEvent = () => setOpen(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('tiya:open-search', onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('tiya:open-search', onOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 30);
    } else {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function handleNavigate(slug: string) {
    if (query.trim()) pushSearchHistory(query);
    setOpen(false);
    window.location.href = `/apps/${slug}`;
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      if (results[activeIndex]) {
        e.preventDefault();
        handleNavigate(results[activeIndex].slug);
      } else if (query.trim()) {
        e.preventDefault();
        pushSearchHistory(query);
        window.location.href = `/search?q=${encodeURIComponent(query.trim())}`;
      }
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search applications (Ctrl+K)"
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
      >
        <Search className="h-4 w-4" aria-hidden="true" />
        <span className="hidden lg:inline">Search apps...</span>
        <kbd className="hidden rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium lg:inline">
          Ctrl K
        </kbd>
      </button>

      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
            role="dialog"
            aria-modal="true"
            aria-label="Quick application search"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -8 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] shadow-2xl"
            >
              <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3.5">
                <Search className="h-5 w-5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Search apps, features, categories, platforms..."
                  className="w-full bg-transparent text-base text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-[var(--border)] px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                  Esc
                </button>
              </div>

              <div className="max-h-[60vh] overflow-y-auto p-2">
                {!query && history.length > 0 && (
                  <div className="mb-2 border-b border-[var(--border)] px-2 pb-2">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Recent Searches
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          clearSearchHistory();
                          setHistory([]);
                        }}
                        className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text)]"
                      >
                        Clear
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {history.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setQuery(term)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text)]"
                        >
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {query ? `Results (${results.length})` : 'Popular Applications'}
                </p>

                {results.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <p className="text-sm font-medium text-[var(--text)]">No matching applications found</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Try searching for a category like &ldquo;video&rdquo;, &ldquo;music&rdquo;, or &ldquo;android&rdquo;.
                    </p>
                  </div>
                ) : (
                  <ul role="listbox">
                    {results.map((app, index) => (
                      <li key={app.id} role="option" aria-selected={index === activeIndex}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => handleNavigate(app.slug)}
                          className={[
                            'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                            index === activeIndex
                              ? 'bg-indigo-500/10 text-[var(--text)]'
                              : 'hover:bg-[var(--bg-subtle)]',
                          ].join(' ')}
                        >
                          <img
                            src={app.logo}
                            alt=""
                            width={36}
                            height={36}
                            className="h-9 w-9 shrink-0 rounded-lg border border-[var(--border)]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-semibold text-[var(--text)]">
                                {app.name}
                              </span>
                              <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                                {app.categoryInfo?.name ?? app.category}
                              </span>
                            </div>
                            <p className="truncate text-xs text-[var(--text-secondary)]">
                              {app.tagline}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2 text-xs text-[var(--text-muted)]">
                            {app.stats?.stars ? <span>★ {formatNumber(app.stats.stars)}</span> : null}
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg-subtle)]/50 px-4 py-2 text-[11px] text-[var(--text-muted)]">
                <span>Use ↑ ↓ to navigate, Enter to open</span>
                <a
                  href={`/search${query ? `?q=${encodeURIComponent(query)}` : ''}`}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-300"
                >
                  Open full search →
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
