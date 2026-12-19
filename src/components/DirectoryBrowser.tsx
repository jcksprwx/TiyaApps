import { useEffect, useMemo, useState } from 'react';
import { Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import type { CategoryEntry, EnrichedApp, PlatformEntry, PlatformId } from '../utils/schema';
import { filterAndSortApps, type SortOption } from '../utils/search';
import { AppCard } from './AppCard';

interface DirectoryBrowserProps {
  apps: EnrichedApp[];
  categories: CategoryEntry[];
  platforms: PlatformEntry[];
  initialCategory?: string;
}

const PAGE_SIZE = 12;

export function DirectoryBrowser({
  apps,
  categories,
  platforms,
  initialCategory = '',
}: DirectoryBrowserProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [platform, setPlatform] = useState<PlatformId | ''>('');
  const [language, setLanguage] = useState('');
  const [license, setLicense] = useState('');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [recentlyUpdatedOnly, setRecentlyUpdatedOnly] = useState(false);
  const [sort, setSort] = useState<SortOption>('stars');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const licenses = useMemo(
    () => Array.from(new Set(apps.map((a) => a.license))).sort((a, b) => a.localeCompare(b)),
    [apps]
  );

  const languages = useMemo(() => {
    const counts = new Map<string, number>();
    for (const app of apps) {
      for (const lang of app.languages) {
        counts.set(lang, (counts.get(lang) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name]) => name);
  }, [apps]);

  // Sync initial filters from URL query string
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('q')) setQuery(params.get('q') ?? '');
    if (!initialCategory && params.get('category')) setCategory(params.get('category') ?? '');
    if (params.get('platform')) setPlatform((params.get('platform') ?? '') as PlatformId | '');
    if (params.get('language')) setLanguage(params.get('language') ?? '');
    if (params.get('license')) setLicense(params.get('license') ?? '');
    if (params.get('featured') === '1') setFeaturedOnly(true);
    if (params.get('updated') === '1') setRecentlyUpdatedOnly(true);
    if (params.get('sort')) setSort(params.get('sort') as SortOption);
  }, [initialCategory]);

  // Reflect active filters into URL query string
  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (!initialCategory && category) params.set('category', category);
    if (platform) params.set('platform', platform);
    if (language) params.set('language', language);
    if (license) params.set('license', license);
    if (featuredOnly) params.set('featured', '1');
    if (recentlyUpdatedOnly) params.set('updated', '1');
    if (sort !== 'stars') params.set('sort', sort);
    const qs = params.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    window.history.replaceState({}, '', nextUrl);
  }, [
    query,
    category,
    platform,
    language,
    license,
    featuredOnly,
    recentlyUpdatedOnly,
    sort,
    initialCategory,
  ]);

  const filtered = useMemo(
    () =>
      filterAndSortApps(apps, {
        query,
        category,
        platform,
        language,
        license,
        featuredOnly,
        recentlyUpdatedOnly,
        sort,
      }),
    [apps, query, category, platform, language, license, featuredOnly, recentlyUpdatedOnly, sort]
  );

  const visibleApps = filtered.slice(0, visibleCount);
  const hasFilters = Boolean(
    query.trim() ||
      (!initialCategory && category) ||
      platform ||
      language ||
      license ||
      featuredOnly ||
      recentlyUpdatedOnly
  );

  function clearFilters() {
    setQuery('');
    if (!initialCategory) setCategory('');
    setPlatform('');
    setLanguage('');
    setLicense('');
    setFeaturedOnly(false);
    setRecentlyUpdatedOnly(false);
    setSort('stars');
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <div className="space-y-6">
      {/* Top toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-[var(--shadow-card)] lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Filter by name, feature, developer, or tag..."
            aria-label="Filter applications"
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-10 pr-4 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-indigo-500/50 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            aria-label="Sort applications"
            className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)] focus:border-indigo-500/50 focus:outline-none"
          >
            <option value="stars">Most GitHub Stars</option>
            <option value="alphabetical">Alphabetical (A–Z)</option>
            <option value="recently-released">Most Recently Released</option>
            <option value="recently-updated">Recently Updated</option>
            <option value="recently-added">Recently Added</option>
          </select>

          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm font-medium text-[var(--text)] lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Filters</span>
          </button>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline filters on desktop / collapsible on mobile */}
      <div
        className={[
          'grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 sm:grid-cols-2 lg:grid lg:grid-cols-6',
          drawerOpen ? 'block' : 'hidden lg:grid',
        ].join(' ')}
      >
        {!initialCategory && (
          <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-muted)]">
            <span>Category</span>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-sm font-normal text-[var(--text)]"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-muted)]">
          <span>Platform</span>
          <select
            value={platform}
            onChange={(e) => {
              setPlatform(e.target.value as PlatformId | '');
              setVisibleCount(PAGE_SIZE);
            }}
            className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-sm font-normal text-[var(--text)]"
          >
            <option value="">All Platforms</option>
            {platforms.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-muted)]">
          <span>Language</span>
          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-sm font-normal text-[var(--text)]"
          >
            <option value="">All Languages</option>
            {languages.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-muted)]">
          <span>License</span>
          <select
            value={license}
            onChange={(e) => {
              setLicense(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            className="h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-sm font-normal text-[var(--text)]"
          >
            <option value="">All Licenses</option>
            {licenses.map((lic) => (
              <option key={lic} value={lic}>
                {lic}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 self-end rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]">
          <input
            type="checkbox"
            checked={featuredOnly}
            onChange={(e) => {
              setFeaturedOnly(e.target.checked);
              setVisibleCount(PAGE_SIZE);
            }}
            className="h-4 w-4 rounded accent-indigo-600"
          />
          <span>Featured only</span>
        </label>

        <label className="flex items-center gap-2 self-end rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]">
          <input
            type="checkbox"
            checked={recentlyUpdatedOnly}
            onChange={(e) => {
              setRecentlyUpdatedOnly(e.target.checked);
              setVisibleCount(PAGE_SIZE);
            }}
            className="h-4 w-4 rounded accent-indigo-600"
          />
          <span>Updated (45d)</span>
        </label>
      </div>

      {/* Results count bar */}
      <div className="flex items-center justify-between text-sm text-[var(--text-secondary)]">
        <p className="inline-flex items-center gap-2">
          <Filter className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
          <span>
            Showing <strong className="text-[var(--text)]">{visibleApps.length}</strong> of{' '}
            <strong className="text-[var(--text)]">{filtered.length}</strong> applications
          </span>
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-300"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Reset all filters
          </button>
        )}
      </div>

      {/* Grid */}
      {visibleApps.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] px-6 py-16 text-center">
          <h3 className="text-lg font-semibold text-[var(--text)]">No applications match your filters</h3>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Try clearing a platform or license filter, or broaden your search query.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleApps.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>
      )}

      {/* Load more */}
      {filtered.length > visibleCount && (
        <div className="flex justify-center pt-4">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-6 text-sm font-semibold text-[var(--text)] shadow-sm transition-colors hover:border-indigo-500/45 hover:bg-[var(--bg-subtle)]"
          >
            Load more applications ({filtered.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
