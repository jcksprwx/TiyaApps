import { Laptop, Monitor, Smartphone, Terminal } from 'lucide-react';
import type { PlatformId } from '../utils/schema';

interface PlatformBadgesProps {
  platforms: PlatformId[];
  size?: 'sm' | 'md';
  showLabels?: boolean;
  prominent?: boolean;
}

const PLATFORM_META: Record<
  PlatformId,
  { label: string; Icon: typeof Monitor }
> = {
  windows: { label: 'Windows', Icon: Monitor },
  macos: { label: 'macOS', Icon: Laptop },
  linux: { label: 'Linux', Icon: Terminal },
  android: { label: 'Android', Icon: Smartphone },
};

export function PlatformBadges({
  platforms,
  size = 'sm',
  showLabels = false,
  prominent = false,
}: PlatformBadgesProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label="Supported platforms">
      {platforms.map((platform) => {
        const meta = PLATFORM_META[platform];
        if (!meta) return null;
        const { label, Icon } = meta;
        return (
          <span
            key={platform}
            title={label}
            className={[
              'inline-flex items-center gap-1 rounded-md border transition-colors',
              size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs font-medium',
              prominent
                ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                : 'border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
            ].join(' ')}
          >
            <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
            {showLabels ? <span>{label}</span> : <span className="sr-only">{label}</span>}
          </span>
        );
      })}
    </div>
  );
}
