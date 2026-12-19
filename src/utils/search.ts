import Fuse from 'fuse.js';
import type { EnrichedApp, PlatformId } from './schema';

export type SortOption =
  | 'stars'
  | 'alphabetical'
  | 'recently-added'
  | 'recently-updated'
  | 'recently-released';

export interface FilterState {
  query?: string;
  category?: string;
  platform?: PlatformId | '';
  language?: string;
  license?: string;
  distribution?: string;
  featuredOnly?: boolean;
  recentlyUpdatedOnly?: boolean;
  sort?: SortOption;
}

export function createAppFuse(apps: EnrichedApp[]) {
  return new Fuse(apps, {
    includeScore: true,
    includeMatches: true,
    threshold: 0.35,
    ignoreLocation: true,
    keys: [
      { name: 'name', weight: 0.4 },
      { name: 'tagline', weight: 0.2 },
      { name: 'description', weight: 0.15 },
      { name: 'features', weight: 0.1 },
      { name: 'languages', weight: 0.09 },
      { name: 'tags', weight: 0.08 },
      { name: 'categoryInfo.name', weight: 0.04 },
      { name: 'repository.owner', weight: 0.02 },
      { name: 'platforms', weight: 0.01 },
    ],
  });
}

export function filterAndSortApps(apps: EnrichedApp[], state: FilterState): EnrichedApp[] {
  let result = apps;

  const q = state.query?.trim();
  if (q) {
    const fuse = createAppFuse(result);
    result = fuse.search(q).map((hit) => hit.item);
  }

  if (state.category) {
    result = result.filter((a) => a.category === state.category);
  }

  if (state.platform) {
    result = result.filter((a) => a.platforms.includes(state.platform as PlatformId));
  }

  if (state.language) {
    const langLower = state.language.toLowerCase();
    result = result.filter((a) =>
      a.languages.some((l) => l.toLowerCase() === langLower)
    );
  }

  if (state.license) {
    result = result.filter((a) => a.license.toLowerCase() === state.license!.toLowerCase());
  }

  if (state.distribution) {
    result = result.filter((a) => a.distributionType === state.distribution);
  }

  if (state.featuredOnly) {
    result = result.filter((a) => a.featured);
  }

  if (state.recentlyUpdatedOnly) {
    const cutoff = Date.now() - 45 * 24 * 60 * 60 * 1000;
    result = result.filter((a) => {
      const dateStr = a.release?.publishedAt ?? a.stats?.pushedAt;
      if (!dateStr) return false;
      return new Date(dateStr).getTime() >= cutoff;
    });
  }

  const sort = state.sort ?? (q ? undefined : 'stars');
  if (!sort) return result;

  const copy = [...result];
  switch (sort) {
    case 'alphabetical':
      copy.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'recently-added':
      copy.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
      break;
    case 'recently-updated':
      copy.sort((a, b) => {
        const da = a.stats?.pushedAt ?? a.release?.publishedAt ?? a.addedAt;
        const db = b.stats?.pushedAt ?? b.release?.publishedAt ?? b.addedAt;
        return new Date(db).getTime() - new Date(da).getTime();
      });
      break;
    case 'recently-released':
      copy.sort((a, b) => {
        const da = a.release?.publishedAt ?? '';
        const db = b.release?.publishedAt ?? '';
        if (!da && !db) return 0;
        if (!da) return 1;
        if (!db) return -1;
        return new Date(db).getTime() - new Date(da).getTime();
      });
      break;
    case 'stars':
    default:
      copy.sort((a, b) => (b.stats?.stars ?? 0) - (a.stats?.stars ?? 0));
      break;
  }

  return copy;
}
