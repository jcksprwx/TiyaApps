import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, ChevronUp, GitCompare, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { EnrichedApp } from '../utils/schema';
import { distributionLabel } from '../utils/format';
import { getCompareList, getFavorites, toggleCompare, toggleFavorite } from '../utils/client-store';
import { PlatformBadges } from './PlatformBadges';
import { LanguageBadge } from './LanguageBadge';
import { FeatureList } from './FeatureList';
import { GitHubStats } from './GitHubStats';
import { DownloadButton } from './DownloadButton';

interface AppCardProps {
  app: EnrichedApp;
  className?: string;
}

export function AppCard({ app, className = '' }: AppCardProps) {
  const [hovered, setHovered] = useState(false);
  const [expandedMobile, setExpandedMobile] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [inCompare, setInCompare] = useState(false);

  const isPreviewOpen = hovered || expandedMobile;
  const downloadUrl =
    app.release?.assets?.[0]?.downloadUrl ?? app.release?.htmlUrl ?? `${app.repository.url}/releases`;

  useEffect(() => {
    setIsFav(getFavorites().includes(app.slug));
    setInCompare(getCompareList().includes(app.slug));

    const onFav = (e: Event) => {
      const detail = (e as CustomEvent<string[]>).detail ?? getFavorites();
      setIsFav(detail.includes(app.slug));
    };
    const onCmp = (e: Event) => {
      const detail = (e as CustomEvent<string[]>).detail ?? getCompareList();
      setInCompare(detail.includes(app.slug));
    };
    window.addEventListener('tiya:favorites-change', onFav);
    window.addEventListener('tiya:compare-change', onCmp);
    return () => {
      window.removeEventListener('tiya:favorites-change', onFav);
      window.removeEventListener('tiya:compare-change', onCmp);
    };
  }, [app.slug]);

  return (
    <motion.article
      layout="position"
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setHovered(false);
        }
      }}
      animate={{
        y: hovered ? -4 : 0,
      }}
      transition={{ type: 'spring', stiffness: 360, damping: 28, mass: 0.8 }}
      className={[
        'group relative flex flex-col overflow-hidden rounded-2xl border transition-colors duration-200',
        'bg-[var(--bg-elevated)]',
        isPreviewOpen
          ? 'border-indigo-500/45 shadow-[var(--shadow-card-hover)]'
          : 'border-[var(--border)] shadow-[var(--shadow-card)]',
        className,
      ].join(' ')}
    >
      {/* Subtle animated gradient wash on hover */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: isPreviewOpen ? 1 : 0 }}
        transition={{ duration: 0.2 }}
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/[0.06] via-transparent to-cyan-500/[0.06]"
      />

      <div className="relative flex flex-1 flex-col p-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3">
          <a href={`/apps/${app.slug}`} className="flex min-w-0 flex-1 items-center gap-3.5">
            <motion.div
              animate={{ scale: isPreviewOpen ? 1.06 : 1, rotate: isPreviewOpen ? -2 : 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 22 }}
              className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] shadow-sm"
            >
              <img
                src={app.logo}
                alt={`${app.name} icon`}
                width={48}
                height={48}
                loading="lazy"
                className="h-full w-full object-contain p-1"
              />
            </motion.div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-base font-semibold tracking-tight text-[var(--text)] transition-colors group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
                  {app.name}
                </h3>
                {app.featured && (
                  <span className="hidden shrink-0 rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-600 sm:inline-block dark:text-indigo-300">
                    Featured
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-[var(--text-muted)]">
                {app.categoryInfo?.name ?? app.category} · {app.license}
              </p>
            </div>
          </a>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => toggleFavorite(app.slug)}
              aria-label={isFav ? `Remove ${app.name} from favorites` : `Save ${app.name} to favorites`}
              aria-pressed={isFav}
              className={[
                'inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors',
                isFav
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-500'
                  : 'border-transparent text-[var(--text-muted)] hover:border-[var(--border)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]',
              ].join(' ')}
            >
              <Heart className="h-3.5 w-3.5" fill={isFav ? 'currentColor' : 'none'} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(app.slug)}
              aria-label={inCompare ? `Remove ${app.name} from comparison` : `Add ${app.name} to comparison`}
              aria-pressed={inCompare}
              title={inCompare ? 'Added to compare' : 'Add to compare'}
              className={[
                'inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors',
                inCompare
                  ? 'border-indigo-500/35 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                  : 'border-transparent text-[var(--text-muted)] hover:border-[var(--border)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]',
              ].join(' ')}
            >
              <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Description */}
        <a href={`/apps/${app.slug}`} className="mt-3.5 block">
          <p className="line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {isPreviewOpen ? app.description : app.tagline}
          </p>
        </a>

        {/* Animated preview expansion (features + compatibility) */}
        <AnimatePresence initial={false}>
          {isPreviewOpen && (
            <motion.div
              key="preview"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="overflow-hidden"
            >
              <div className="mt-3.5 border-t border-[var(--border)] pt-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Highlights
                </p>
                <FeatureList features={app.features} limit={3} animate compact />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Meta strip */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <PlatformBadges platforms={app.platforms} prominent={isPreviewOpen} />
            <LanguageBadge languages={app.languages} limit={isPreviewOpen ? 2 : 1} />
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              {distributionLabel(app.distributionType)}
            </span>
          </div>
        </div>

        {/* Stats + actions footer (always accessible on mobile & desktop) */}
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3.5">
          <GitHubStats
            stars={app.stats?.stars}
            version={app.release?.tagName}
          />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setExpandedMobile((v) => !v)}
              aria-expanded={expandedMobile}
              aria-label={expandedMobile ? `Collapse ${app.name} preview` : `Expand ${app.name} preview`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] md:hidden"
            >
              {expandedMobile ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <DownloadButton href={downloadUrl} label="Get" />
            <a
              href={`/apps/${app.slug}`}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 text-xs font-medium text-[var(--text)] transition-colors hover:border-indigo-500/40 hover:bg-[var(--bg-subtle)]"
            >
              <span>Details</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
