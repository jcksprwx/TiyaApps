import { describe, expect, it } from 'vitest';
import { getAllApps } from '../../src/utils/catalog';
import { filterAndSortApps } from '../../src/utils/search';

describe('search and filtering engine', () => {
  const apps = getAllApps();

  it('finds apps by fuzzy query', () => {
    const hits = filterAndSortApps(apps, { query: 'obs' });
    expect(hits.some((a) => a.slug === 'obs-studio')).toBe(true);
  });

  it('filters by category and platform together', () => {
    const hits = filterAndSortApps(apps, {
      category: 'audio-music',
      platform: 'android',
    });
    expect(hits.some((a) => a.slug === 'opentune')).toBe(true);
    expect(hits.every((a) => a.platforms.includes('android'))).toBe(true);
  });

  it('filters by featured only', () => {
    const hits = filterAndSortApps(apps, { featuredOnly: true });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((a) => a.featured)).toBe(true);
  });

  it('sorts alphabetically and by stars', () => {
    const alpha = filterAndSortApps(apps, { sort: 'alphabetical' });
    expect(alpha[0].name.localeCompare(alpha[1].name)).toBeLessThanOrEqual(0);

    const byStars = filterAndSortApps(apps, { sort: 'stars' });
    expect(byStars[0].stats?.stars ?? 0).toBeGreaterThanOrEqual(byStars[1].stats?.stars ?? 0);
  });
});
