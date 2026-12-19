import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, ChevronUp, GitCompare, Heart, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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
  const cardRef = useRef<HTMLElement | null>(null);

  const isPreviewOpen = hovered || expandedMobile;
  const catColor = app.categoryInfo?.color ?? 'var(--accent)';
  const downloadUrl =
    app.release?.assets?.[0]?.downloadUrl ??
    app.release?.htmlUrl ??
    (app.releaseTracking.enabled ? `${app.repository.url}/releases` : app.website || app.repository.url);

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

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <motion.article
      ref={cardRef}
      layout="position"
      onMouseMove={handleMouseMove}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setHovered(false);
        }
      }}
      transition={{ type: 'spring', stiffness: 360, damping: 30, mass: 0.8 }}
      style={{ '--card-accent': catColor } as React.CSSProperties}
      className={[
        'group relative flex flex-col overflow-hidden border bg-[var(--bg-elevated)] transition-[border-color,background-color,box-shadow] duration-250',
        isPreviewOpen
          ? 'z-10 border-[var(--line-strong)] shadow-[0_18px_40px_-24px_rgba(0,0,0,0.45)]'
          : 'border-[var(--line)]',
        className,
      ].join(' ')}
    >
      {/* Animated top category-colored accent sweep */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] origin-left transition-transform duration-300 ease-out"
        style={{
          background: `linear-gradient(90deg, ${catColor}, var(--accent))`,
          transform: isPreviewOpen ? 'scaleX(1)' : 'scaleX(0)',
        }}
      />

      {/* Ambient corner color glow + cursor-following spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: isPreviewOpen ? 1 : 0,
          background: `radial-gradient(280px circle at var(--mx, 50%) var(--my, 20%), color-mix(in srgb, ${catColor} 14%, transparent), transparent 68%), radial-gradient(360px circle at 100% 0%, color-mix(in srgb, ${catColor} 12%, transparent), transparent 62%)`,
        }}
      />

      <div className="relative z-10 flex flex-1 flex-col p-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3">
          <a href={`/apps/${app.slug}`} className="flex min-w-0 flex-1 items-center gap-3.5">
            <motion.div
              animate={{
                scale: isPreviewOpen ? 1.07 : 1,
                y: isPreviewOpen ? -2 : 0,
                rotate: isPreviewOpen ? -2 : 0,
              }}
              transition={{ type: 'spring', stiffness: 400, damping: 22 }}
              className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--bg-subtle)] transition-shadow duration-300"
              style={
                isPreviewOpen
                  ? {
                      borderColor: `color-mix(in srgb, ${catColor} 55%, var(--line))`,
                      boxShadow: `0 10px 24px -8px color-mix(in srgb, ${catColor} 45%, transparent)`,
                    }
                  : undefined
              }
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
                <h3
                  className="truncate text-base font-semibold tracking-tight text-[var(--text-strong)] transition-colors duration-200"
                  style={isPreviewOpen ? { color: catColor } : undefined}
                >
                  {app.name}
                </h3>
                {app.featured && (
                  <span
                    className="hidden shrink-0 border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] sm:inline-block"
                    style={{
                      borderColor: `color-mix(in srgb, ${catColor} 40%, transparent)`,
                      backgroundColor: `color-mix(in srgb, ${catColor} 12%, transparent)`,
                      color: catColor,
                    }}
                  >
                    Featured
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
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
                'inline-flex h-8 w-8 items-center justify-center border transition-colors',
                isFav
                  ? 'border-rose-500/35 bg-rose-500/10 text-rose-500'
                  : 'border-transparent text-[var(--text-muted)] hover:border-[var(--line)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)]',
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
                'inline-flex h-8 w-8 items-center justify-center border transition-colors',
                inCompare
                  ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                  : 'border-transparent text-[var(--text-muted)] hover:border-[var(--line)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-strong)]',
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

        {/* Stylish framed preview reveal (features + highlights) */}
        <AnimatePresence initial={false}>
          {isPreviewOpen && (
            <motion.div
              key="preview"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div
                className="relative mt-4 border bg-[var(--bg)]/75 p-3.5 backdrop-blur-sm"
                style={{
                  borderColor: `color-mix(in srgb, ${catColor} 32%, var(--line))`,
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-[2px]"
                  style={{ backgroundColor: catColor }}
                />
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                    style={{ color: catColor }}
                  >
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Key Highlights
                  </span>
                  {app.release?.tagName && (
                    <span className="font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
                      {app.release.tagName}
                    </span>
                  )}
                </div>
                <FeatureList
                  features={app.features}
                  limit={3}
                  animate
                  compact
                  accentColor={catColor}
                />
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
            <span className="rounded-sm border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-emerald-700 dark:text-emerald-300">
              {distributionLabel(app.distributionType)}
            </span>
          </div>
        </div>

        {/* Stats + actions footer (always accessible on mobile & desktop) */}
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3.5">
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
              className="inline-flex h-8 w-8 items-center justify-center border border-[var(--line)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] md:hidden"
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
              className="inline-flex h-8 items-center gap-1 border border-[var(--line)] bg-[var(--bg)] px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#0b0b0c]"
            >
              <span>Details</span>
              <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
