import { Download, ExternalLink } from 'lucide-react';

interface DownloadButtonProps {
  href: string;
  label?: string;
  external?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md';
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function DownloadButton({
  href,
  label = 'Download',
  external = true,
  variant = 'primary',
  size = 'sm',
  className = '',
  onClick,
}: DownloadButtonProps) {
  const styles = {
    primary: 'btn-gradient text-white',
    secondary:
      'border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text)] hover:border-indigo-500/45 hover:bg-[var(--bg-subtle)]',
    ghost:
      'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--bg-subtle)]',
  }[variant];

  const sizing =
    size === 'sm' ? 'h-8 px-3 text-xs gap-1.5 rounded-lg' : 'h-10 px-4 text-sm gap-2 rounded-xl';

  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      onClick={onClick}
      className={[
        'inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none',
        styles,
        sizing,
        className,
      ].join(' ')}
    >
      {external ? (
        <Download className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
      ) : null}
      <span>{label}</span>
      {external && size === 'md' ? (
        <ExternalLink className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
      ) : null}
    </a>
  );
}
