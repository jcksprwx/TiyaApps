const FAVORITES_KEY = 'tiya-apps:favorites';
const COMPARE_KEY = 'tiya-apps:compare';
const SEARCH_HISTORY_KEY = 'tiya-apps:search-history';
const THEME_KEY = 'tiya-apps:theme';

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or storage restrictions
  }
}

export function getFavorites(): string[] {
  return safeRead<string[]>(FAVORITES_KEY, []);
}

export function toggleFavorite(slug: string): string[] {
  const current = new Set(getFavorites());
  if (current.has(slug)) {
    current.delete(slug);
  } else {
    current.add(slug);
  }
  const next = Array.from(current);
  safeWrite(FAVORITES_KEY, next);
  window.dispatchEvent(new CustomEvent('tiya:favorites-change', { detail: next }));
  return next;
}

export function getCompareList(): string[] {
  return safeRead<string[]>(COMPARE_KEY, []);
}

export function setCompareList(slugs: string[]): void {
  const next = Array.from(new Set(slugs)).slice(0, 4);
  safeWrite(COMPARE_KEY, next);
  window.dispatchEvent(new CustomEvent('tiya:compare-change', { detail: next }));
}

export function toggleCompare(slug: string): string[] {
  const current = getCompareList();
  const next = current.includes(slug)
    ? current.filter((s) => s !== slug)
    : [...current, slug].slice(-4);
  setCompareList(next);
  return next;
}

export function getSearchHistory(): string[] {
  return safeRead<string[]>(SEARCH_HISTORY_KEY, []);
}

export function pushSearchHistory(query: string): string[] {
  const cleaned = query.trim();
  if (!cleaned) return getSearchHistory();
  const next = [cleaned, ...getSearchHistory().filter((q) => q.toLowerCase() !== cleaned.toLowerCase())].slice(0, 8);
  safeWrite(SEARCH_HISTORY_KEY, next);
  return next;
}

export function clearSearchHistory(): void {
  safeWrite(SEARCH_HISTORY_KEY, []);
}

export type ThemePreference = 'light' | 'dark' | 'system';

export function getThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const val = window.localStorage.getItem(THEME_KEY);
    if (val === 'light' || val === 'dark' || val === 'system') return val;
  } catch {
    // ignore
  }
  return 'system';
}

export function applyTheme(pref: ThemePreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_KEY, pref);
  } catch {
    // ignore
  }
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark = pref === 'dark' || (pref === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', shouldBeDark);
}
