import { GitFork, Star, Tag } from 'lucide-react';
import { formatNumber } from '../utils/format';

interface GitHubStatsProps {
  stars?: number | null;
  forks?: number | null;
  version?: string | null;
  showForks?: boolean;
  compact?: boolean;
}

export function GitHubStats({
  stars,
  forks,
  version,
  showForks = false,
  compact = true,
}: GitHubStatsProps) {
  return (
    <div
      className={[
        'flex flex-wrap items-center gap-3 text-[var(--text-secondary)]',
        compact ? 'text-xs' : 'text-sm',
      ].join(' ')}
    >
      {typeof stars === 'number' && (
        <span className="inline-flex items-center gap-1 font-medium tabular-nums" title={`${stars.toLocaleString()} GitHub stars`}>
          <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
          <span>{formatNumber(stars)}</span>
        </span>
      )}
      {showForks && typeof forks === 'number' && forks > 0 && (
        <span className="inline-flex items-center gap-1 tabular-nums" title={`${forks.toLocaleString()} forks`}>
          <GitFork className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
          <span>{formatNumber(forks)}</span>
        </span>
      )}
      {version && (
        <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--text-secondary)]">
          <Tag className="h-2.5 w-2.5" aria-hidden="true" />
          <span>{version}</span>
        </span>
      )}
    </div>
  );
}
