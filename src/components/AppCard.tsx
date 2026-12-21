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
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setHovered(false);
        }
      }}
      style={{ '--card-accent': catColor } as React.CSSProperties}
      className={[
        'group relative flex h-full min-h-[246px] flex-col overflow-hidden border bg-[var(--bg-elevated)] transition-[border-color,background-color,box-shadow] duration-300',
        isPreviewOpen
          ? 'z-10 border-[var(--line-strong)] shadow-[0_20px_48px_-24px_rgba(0,0,0,0.45)]'
          : 'border-[var(--line)]',
        className,
      ].join(' ')}
    >
      {/* Animated top category-colored accent sweep */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px] origin-left transition-transform duration-300 ease-out"
        style={{
          background: `linear-gradient(90deg, ${catColor}, var(--accent))`,
          transform: isPreviewOpen ? 'scaleX(1)' : 'scaleX(0)',
        }}
      />

      {/* Ambient corner color glow + cursor-following spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
        style={{
          opacity: isPreviewOpen ? 1 : 0,
          background: `radial-gradient(280px circle at var(--mx, 50%) var(--my, 20%), color-mix(in srgb, ${catColor} 15%, transparent), transparent 68%), radial-gradient(360px circle at 100% 0%, color-mix(in srgb, ${catColor} 13%, transparent), transparent 62%)`,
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
              transition={{ type: 'spring', stiffness: 400, damping: 24 }}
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

        {/* Fixed-height body slot: description smoothly cross-fades with highlights drawer (zero row height jump!) */}
        <div className="relative mt-3.5 flex-1">
          <a
            href={`/apps/${app.slug}`}
            className="block transition-all duration-250 ease-out"
            style={{
              opacity: hovered ? 0 : 1,
              transform: hovered ? 'translateY(-6px)' : 'translateY(0)',
              pointerEvents: hovered ? 'none' : 'auto',
            }}
          >
            <p className="line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {app.tagline}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <PlatformBadges platforms={app.platforms} />
                <LanguageBadge languages={app.languages} limit={1} />
              </div>
              <span className="rounded-sm border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-emerald-700 dark:text-emerald-300">
                {distributionLabel(app.distributionType)}
              </span>
            </div>
          </a>

          {/* Desktop smooth floating highlights overlay — shows all 3 full highlights, never expands the row */}
          <AnimatePresence>
            {hovered && (
              <motion.a
                key="hover-highlights"
                href={`/apps/${app.slug}`}
                initial={{ opacity: 0, y: 10, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.985 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 z-20 hidden flex-col justify-start gap-1.5 overflow-y-auto border bg-[var(--bg)]/92 px-3 py-2.5 backdrop-blur-md md:flex"
                style={{
                  borderColor: `color-mix(in srgb, ${catColor} 38%, var(--line))`,
                  boxShadow: `inset 2px 0 0 ${catColor}`,
                }}
              >
                <div className="flex shrink-0 items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1 font-mono text-[9px] font-bold uppercase tracking-[0.14em]"
                    style={{ color: catColor }}
                  >
                    <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                    Key Highlights
                  </span>
                  <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    {app.release?.tagName ?? app.license}
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {app.features.slice(0, 3).map((feat, idx) => (
                    <motion.li
                      key={feat}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.2, delay: 0.04 + idx * 0.045, ease: [0.22, 1, 0.36, 1] }}
                      className="flex items-start gap-2 text-[11px] font-medium leading-[1.35] text-[var(--text)]"
                    >
                      <span
                        className="mt-[5px] h-1.5 w-1.5 shrink-0 rotate-45"
                        style={{ backgroundColor: catColor }}
                        aria-hidden="true"
                      />
                      <span>{feat}</span>
                    </motion.li>
                  ))}
                </ul>
              </motion.a>
            )}
          </AnimatePresence>

          {/* Mobile inline expand/collapse (since touch has no hover) */}
          <AnimatePresence initial={false}>
            {expandedMobile && (
              <motion.div
                key="mobile-preview"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden md:hidden"
              >
                <div
                  className="relative mt-3 border bg-[var(--bg)]/80 p-3"
                  style={{ borderColor: `color-mix(in srgb, ${catColor} 32%, var(--line))` }}
                >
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
        </div>

        {/* Stats + actions footer (always aligned across every card in the row) */}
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
    </article>
  );
}
