const LANGUAGE_COLORS: Record<string, string> = {
  Rust: '#dea584',
  'C++': '#f34b7d',
  C: '#64748b',
  'C#': '#178600',
  Kotlin: '#a97bff',
  Java: '#b07219',
  Dart: '#00b4ab',
  Go: '#00add8',
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  Python: '#3572a5',
  Lua: '#000080',
  'Objective-C': '#438eff',
  Shell: '#89e051',
  Assembly: '#6e4c13',
  'Vim Script': '#199f4b',
  Slint: '#2379f4',
  Svelte: '#ff3e00',
};

interface LanguageBadgeProps {
  languages: string[];
  limit?: number;
  size?: 'sm' | 'md';
  linked?: boolean;
}

export function LanguageBadge({
  languages,
  limit = 1,
  size = 'sm',
  linked = true,
}: LanguageBadgeProps) {
  if (!languages || languages.length === 0) return null;
  const shown = languages.slice(0, limit);
  const extra = languages.length - shown.length;

  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label="Programming languages">
      {shown.map((lang) => {
        const dotColor = LANGUAGE_COLORS[lang] ?? '#6366f1';
        const className = [
          'inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] font-medium text-[var(--text-secondary)]',
          linked
            ? 'transition-colors hover:border-[var(--accent)] hover:text-[var(--text-strong)]'
            : '',
          size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs',
        ].join(' ');
        const inner = (
          <>
            <span
              className={
                size === 'sm'
                  ? 'h-1.5 w-1.5 shrink-0 rounded-full'
                  : 'h-2 w-2 shrink-0 rounded-full'
              }
              style={{ backgroundColor: dotColor }}
              aria-hidden="true"
            />
            <span>{lang}</span>
          </>
        );
        if (linked) {
          return (
            <a
              key={lang}
              href={`/apps?language=${encodeURIComponent(lang)}`}
              title={`Browse all ${lang} apps`}
              className={className}
            >
              {inner}
            </a>
          );
        }
        return (
          <span key={lang} className={className}>
            {inner}
          </span>
        );
      })}
      {extra > 0 && (
        <span className="text-[10px] font-medium text-[var(--text-muted)]">+{extra}</span>
      )}
    </div>
  );
}
