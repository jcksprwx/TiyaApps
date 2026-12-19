import { ArrowUpRight } from 'lucide-react';
import type { EnrichedApp } from '../utils/schema';
import { formatDate } from '../utils/format';
import { GitHubStats } from './GitHubStats';
import { PlatformBadges } from './PlatformBadges';

interface CompactAppCardProps {
  app: EnrichedApp;
  showDate?: boolean;
}

export function CompactAppCard({ app, showDate = false }: CompactAppCardProps) {
  return (
    <a
      href={`/apps/${app.slug}`}
      className="hover-sweep group flex items-center gap-3.5 bg-[var(--bg-elevated)] p-4 transition-colors duration-150 hover:bg-[var(--bg-subtle)]/60"
    >
      <img
        src={app.logo}
        alt={`${app.name} icon`}
        width={44}
        height={44}
        loading="lazy"
        className="h-11 w-11 shrink-0 border border-[var(--line)] bg-[var(--bg-sunken)] object-contain p-1 transition-transform duration-200 group-hover:-translate-y-0.5"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-sm font-semibold text-[var(--text)] group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
            {app.name}
          </h3>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-indigo-500" aria-hidden="true" />
        </div>
        <p className="truncate text-xs text-[var(--text-secondary)]">{app.tagline}</p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <GitHubStats stars={app.stats?.stars} version={app.release?.tagName} />
          {showDate && app.release?.publishedAt ? (
            <span className="text-[11px] text-[var(--text-muted)]">
              {formatDate(app.release.publishedAt)}
            </span>
          ) : (
            <PlatformBadges platforms={app.platforms} />
          )}
        </div>
      </div>
    </a>
  );
}
