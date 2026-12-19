import { useEffect, useMemo, useState } from 'react';
import { Clock, Search, X } from 'lucide-react';
import type { CategoryEntry, EnrichedApp, PlatformEntry, PlatformId } from '../utils/schema';
import { filterAndSortApps } from '../utils/search';
import { clearSearchHistory, getSearchHistory, pushSearchHistory } from '../utils/client-store';
import { AppCard } from './AppCard';

interface SearchPageViewProps {
  apps: EnrichedApp[];
  categories: CategoryEntry[];
  platforms: PlatformEntry[];
}

const SUGGESTIONS = ['music', 'video', 'android', 'password', 'editor', 'sync', 'game engine'];

export function SearchPageView({ apps, categories, platforms }: SearchPageViewProps) {
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState<PlatformId | ''>('');
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    if (q) setQuery(q);
    setHistory(getSearchHistory());
  }, []);

  const results = useMemo(
    () =>
      filterAndSortApps(apps, {
        query,
        platform,
        sort: query.trim() ? undefined : 'stars',
      }),
    [apps, query, platform]
  );

  const matchingCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories.slice(0, 6);
    return categories
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [categories, query]);

  function commitSearch(value: string) {
    setQuery(value);
    if (value.trim()) {
      setHistory(pushSearchHistory(value));
    }
  }

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-card)]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim()) commitSearch(query);
            }}
            autoFocus
            placeholder="Search apps, features, developers, or platforms..."
            className="h-14 w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] pl-12 pr-12 text-base text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-indigo-500/50 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear query"
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[var(--text-muted)]">Platform:</span>
          <button
            type="button"
            onClick={() => setPlatform('')}
            className={[
              'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
              !platform
                ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]',
            ].join(' ')}
          >
            All
          </button>
          {platforms.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPlatform(p.id)}
              className={[
                'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                platform === p.id
                  ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                  : 'border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]',
              ].join(' ')}
            >
              {p.name}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[var(--text-muted)]">Try:</span>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => commitSearch(s)}
              className="rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-[var(--text-secondary)] hover:text-[var(--text)]"
            >
              {s}
            </button>
          ))}
        </div>

        {history.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3 text-xs">
            <span className="font-medium text-[var(--text-muted)]">Recent:</span>
            {history.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2 py-0.5 text-[var(--text-secondary)] hover:text-[var(--text)]"
              >
                <Clock className="h-3 w-3" aria-hidden="true" />
                {term}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                clearSearchHistory();
                setHistory([]);
              }}
              className="ml-auto text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              Clear history
            </button>
          </div>
        )}
      </div>

      {matchingCategories.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Suggested Categories
          </h2>
          <div className="flex flex-wrap gap-2">
            {matchingCategories.map((cat) => (
              <a
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:border-indigo-500/40"
              >
                {cat.name}
              </a>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--text)]">
            {query.trim()
              ? `${results.length} result${results.length === 1 ? '' : 's'} for “${query.trim()}”`
              : 'All Applications'}
          </h2>
        </div>

        {results.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-12 text-center">
            <p className="text-base font-semibold text-[var(--text)]">No matching applications</p>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Try one of the suggested keywords above or browse the full directory.
            </p>
            <a
              href="/apps"
              className="mt-4 inline-flex h-10 items-center rounded-xl bg-indigo-600 px-5 text-sm font-medium text-white hover:bg-indigo-500"
            >
              Explore all apps
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {results.map((app) => (
              <AppCard key={app.id} app={app} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
