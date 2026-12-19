import { useEffect, useMemo, useRef, useState } from 'react';
import Fuse from 'fuse.js';
import { ArrowRight, Search, X } from 'lucide-react';
import { formatNumber } from '../utils/format';

interface SearchIndexEntry {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  categoryName: string;
  platforms: string[];
  license: string;
  features: string[];
  tags: string[];
  languages?: string[];
  owner: string;
  logo: string;
  stars: number;
  version: string | null;
}

export function HeroSearch() {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchIndexEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const loadedRef = useRef(false);

  async function ensureIndexLoaded() {
    if (loadedRef.current) return;
    loadedRef.current = true;
    setLoading(true);
    try {
      const res = await fetch('/data/search-index.json');
      if (res.ok) {
        const data = (await res.json()) as SearchIndexEntry[];
        setItems(data);
      }
    } catch {
      loadedRef.current = false;
    } finally {
      setLoading(false);
    }
  }

  const fuse = useMemo(
    () =>
      new Fuse(items, {
        threshold: 0.35,
        ignoreLocation: true,
        keys: [
          { name: 'name', weight: 0.4 },
          { name: 'tagline', weight: 0.2 },
          { name: 'description', weight: 0.14 },
          { name: 'languages', weight: 0.1 },
          { name: 'tags', weight: 0.08 },
          { name: 'categoryName', weight: 0.05 },
          { name: 'owner', weight: 0.03 },
        ],
      }),
    [items]
  );

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) {
      return [...items].sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0)).slice(0, 6);
    }
    return fuse.search(q).slice(0, 7).map((hit) => hit.item);
  }, [items, fuse, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (open && results[activeIndex] && query.trim()) {
      window.location.href = `/apps/${results[activeIndex].slug}`;
      return;
    }
    const trimmed = query.trim();
    window.location.href = trimmed
      ? `/search?q=${encodeURIComponent(trimmed)}`
      : '/apps';
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    }
  }

  return (
    <div ref={containerRef} className="relative mx-auto mt-8 w-full max-w-2xl text-left">
      <form
        onSubmit={handleSubmit}
        className="flex w-full items-center border border-[var(--line-strong)] bg-[var(--bg-elevated)] transition-colors focus-within:border-[var(--accent)]"
      >
        <Search className="ml-4 h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onFocus={() => {
            setOpen(true);
            void ensureIndexLoaded();
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            void ensureIndexLoaded();
          }}
          onKeyDown={handleKeyDown}
          placeholder="SEARCH APPS, LANGUAGES (RUST, C++), OR PLATFORMS..."
          aria-label="Search Tiya Apps"
          aria-expanded={open}
          aria-controls="hero-search-results"
          autoComplete="off"
          className="h-12 w-full bg-transparent px-3 font-mono text-xs tracking-wide text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none sm:text-[13px]"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOpen(true);
            }}
            aria-label="Clear search"
            className="mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-strong)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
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

      {open && (
        <div
          id="hero-search-results"
          role="listbox"
          aria-label="Live search results"
          className="absolute left-0 right-0 top-full z-40 border border-t-0 border-[var(--line-strong)] bg-[var(--bg-elevated)] shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--bg-sunken)]/60 px-4 py-1.5">
            <span className="hud-label">
              {loading
                ? 'LOADING INDEX...'
                : query.trim()
                  ? `${results.length} MATCH${results.length === 1 ? '' : 'ES'}`
                  : 'POPULAR APPLICATIONS'}
            </span>
            {query.trim() && (
              <a
                href={`/search?q=${encodeURIComponent(query.trim())}`}
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--accent-ink)] hover:underline"
              >
                ALL RESULTS ↗
              </a>
            )}
          </div>

          {!loading && results.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-medium text-[var(--text)]">
                No apps matched &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                TRY &ldquo;RUST&rdquo;, &ldquo;ANDROID&rdquo;, &ldquo;MUSIC&rdquo;, OR &ldquo;DOWNLOAD&rdquo;
              </p>
            </div>
          ) : (
            <ul className="max-h-[360px] divide-y divide-[var(--line)] overflow-y-auto">
              {results.map((app, index) => (
                <li key={app.id} role="option" aria-selected={index === activeIndex}>
                  <a
                    href={`/apps/${app.slug}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={[
                      'flex items-center gap-3 px-4 py-3 transition-colors',
                      index === activeIndex
                        ? 'bg-[var(--bg-subtle)]'
                        : 'hover:bg-[var(--bg-subtle)]/60',
                    ].join(' ')}
                  >
                    <img
                      src={app.logo}
                      alt=""
                      width={36}
                      height={36}
                      className="h-9 w-9 shrink-0 border border-[var(--line)] bg-[var(--bg-sunken)] object-contain p-1"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[var(--text-strong)]">
                          {app.name}
                        </span>
                        <span className="shrink-0 border border-[var(--line)] bg-[var(--bg-sunken)] px-1.5 py-px font-mono text-[10px] text-[var(--text-muted)]">
                          {app.categoryName}
                        </span>
                        {app.version && (
                          <span className="hidden shrink-0 font-mono text-[10px] text-[var(--accent-ink)] sm:inline">
                            {app.version}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[var(--text-secondary)]">{app.tagline}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-[var(--text-muted)]">
                      {app.stars > 0 && <span>★ {formatNumber(app.stars)}</span>}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
