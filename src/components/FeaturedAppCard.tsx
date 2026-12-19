import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { EnrichedApp } from '../utils/schema';
import { PlatformBadges } from './PlatformBadges';
import { LanguageBadge } from './LanguageBadge';
import { FeatureList } from './FeatureList';
import { GitHubStats } from './GitHubStats';
import { DownloadButton } from './DownloadButton';

interface FeaturedAppCardProps {
  app: EnrichedApp;
}

export function FeaturedAppCard({ app }: FeaturedAppCardProps) {
  const [hovered, setHovered] = useState(false);
  const downloadUrl =
    app.release?.assets?.[0]?.downloadUrl ?? app.release?.htmlUrl ?? `${app.repository.url}/releases`;

  return (
    <motion.article
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      animate={{ y: hovered ? -5 : 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-card)] transition-all duration-200 hover:border-indigo-500/50 hover:shadow-[var(--shadow-card-hover)] sm:p-7"
    >
      {/* Top gradient hairline accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent opacity-60 transition-opacity group-hover:opacity-100"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gradient-to-br from-indigo-500/18 via-violet-500/12 to-cyan-500/10 blur-3xl transition-opacity duration-300 group-hover:opacity-100"
      />
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <a href={`/apps/${app.slug}`} className="flex items-center gap-4">
            <motion.img
              animate={{ scale: hovered ? 1.07 : 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              src={app.logo}
              alt={`${app.name} icon`}
              width={60}
              height={60}
              loading="lazy"
              className="h-[60px] w-[60px] rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] object-contain p-1.5 shadow-sm"
            />
            <div>
              <div className="mb-1 inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>Featured</span>
              </div>
              <h3 className="text-xl font-bold tracking-tight text-[var(--text)] transition-colors group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
                {app.name}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {app.repository.owner} / {app.repository.name} · {app.license}
              </p>
            </div>
          </a>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
          {app.description}
        </p>

        <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)]/65 p-3.5">
          <FeatureList features={app.features} limit={3} compact />
        </div>
      </div>

      <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <PlatformBadges platforms={app.platforms} showLabels={false} prominent={hovered} />
            <LanguageBadge languages={app.languages} limit={2} />
          </div>
          <GitHubStats
            stars={app.stats?.stars}
            version={app.release?.tagName}
          />
        </div>
        <div className="flex items-center gap-2">
          <DownloadButton href={downloadUrl} label="Download" size="md" />
          <a
            href={`/apps/${app.slug}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm font-medium text-[var(--text)] transition-colors hover:border-indigo-500/40 hover:bg-[var(--bg-subtle)]"
          >
            <span>Explore</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </motion.article>
  );
}
