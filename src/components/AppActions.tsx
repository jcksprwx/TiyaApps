import { useEffect, useState } from 'react';
import { GitCompare, Heart } from 'lucide-react';
import { getCompareList, getFavorites, toggleCompare, toggleFavorite } from '../utils/client-store';

interface AppActionsProps {
  slug: string;
  name: string;
}

export function AppActions({ slug, name }: AppActionsProps) {
  const [isFav, setIsFav] = useState(false);
  const [inCompare, setInCompare] = useState(false);

  useEffect(() => {
    setIsFav(getFavorites().includes(slug));
    setInCompare(getCompareList().includes(slug));

    const onFav = (e: Event) => {
      const detail = (e as CustomEvent<string[]>).detail ?? getFavorites();
      setIsFav(detail.includes(slug));
    };
    const onCmp = (e: Event) => {
      const detail = (e as CustomEvent<string[]>).detail ?? getCompareList();
      setInCompare(detail.includes(slug));
    };
    window.addEventListener('tiya:favorites-change', onFav);
    window.addEventListener('tiya:compare-change', onCmp);
    return () => {
      window.removeEventListener('tiya:favorites-change', onFav);
      window.removeEventListener('tiya:compare-change', onCmp);
    };
  }, [slug]);

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => toggleFavorite(slug)}
        aria-pressed={isFav}
        className={[
          'inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors',
          isFav
            ? 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400'
            : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]',
        ].join(' ')}
      >
        <Heart className="h-4 w-4" fill={isFav ? 'currentColor' : 'none'} aria-hidden="true" />
        <span>{isFav ? 'Saved' : 'Save'}</span>
      </button>
      <button
        type="button"
        onClick={() => toggleCompare(slug)}
        aria-pressed={inCompare}
        aria-label={inCompare ? `Remove ${name} from compare` : `Compare ${name}`}
        className={[
          'inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors',
          inCompare
            ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
            : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]',
        ].join(' ')}
      >
        <GitCompare className="h-4 w-4" aria-hidden="true" />
        <span>{inCompare ? 'In Compare' : 'Compare'}</span>
      </button>
    </div>
  );
}
