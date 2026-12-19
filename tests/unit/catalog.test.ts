import { describe, expect, it } from 'vitest';
import { validateCatalog } from '../../scripts/validate-catalog';
import { getAllApps, getCategories, getDirectoryStats, getRelatedApps } from '../../src/utils/catalog';
import { normalizeVersion } from '../../src/utils/format';
import { renderSafeMarkdown } from '../../src/utils/sanitize';

describe('catalog validation and loading', () => {
  it('validates all catalog JSON files cleanly', () => {
    const result = validateCatalog();
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.appCount).toBeGreaterThanOrEqual(10);
  });

  it('loads enriched apps with unique ids and slugs', () => {
    const apps = getAllApps();
    const ids = new Set(apps.map((a) => a.id));
    const slugs = new Set(apps.map((a) => a.slug));
    expect(ids.size).toBe(apps.length);
    expect(slugs.size).toBe(apps.length);
  });

  it('calculates directory stats dynamically from real data', () => {
    const stats = getDirectoryStats();
    const apps = getAllApps();
    const categories = getCategories();
    expect(stats.totalApps).toBe(apps.length);
    expect(stats.totalCategories).toBe(categories.length);
    expect(stats.supportedPlatforms).toBe(4);
    expect(stats.trackedRepos).toBeGreaterThan(0);
  });

  it('returns related apps excluding the target app', () => {
    const apps = getAllApps();
    const target = apps[0];
    const related = getRelatedApps(target, 4);
    expect(related.length).toBeLessThanOrEqual(4);
    expect(related.some((a) => a.id === target.id)).toBe(false);
  });

  it('normalizes release version tags cleanly', () => {
    expect(normalizeVersion('v1.2.0')).toBe('1.2.0');
    expect(normalizeVersion('release-5.3.1')).toBe('5.3.1');
    expect(normalizeVersion('4.8-stable')).toBe('4.8');
    expect(normalizeVersion('Audacity-4.0.2')).toBe('4.0.2');
  });

  it('sanitizes unsafe HTML and javascript URLs from release markdown', () => {
    const dirty = 'Hello <script>alert(1)</script> [bad](javascript:alert(2)) [ok](https://github.com)';
    const clean = renderSafeMarkdown(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('https://github.com');
  });
});
