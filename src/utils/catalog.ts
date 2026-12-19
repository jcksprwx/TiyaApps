import fs from 'node:fs';
import path from 'node:path';
import type {
  AppEntry,
  CategoryEntry,
  EnrichedApp,
  GitHubReleaseData,
  GitHubStatsData,
  PlatformEntry,
  SyncStatusData,
} from './schema';
import { appSchema, categorySchema, platformSchema } from './schema';

const ROOT = process.cwd();

function readJsonFile<T>(relativePath: string, fallback: T): T {
  const fullPath = path.join(ROOT, relativePath);
  if (!fs.existsSync(fullPath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(fullPath, 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

export function getSiteConfig() {
  return readJsonFile('content/site-config.json', {
    name: 'Tiya Apps',
    tagline: 'Discover. Explore. Download.',
    description: 'An independent directory of third-party open-source and freeware applications.',
    url: 'https://tiyaapps.pages.dev',
    repository: {
      owner: 'tiyaapps',
      name: 'tiya-apps',
      url: 'https://github.com/tiyaapps/tiya-apps',
    },
    disclaimer:
      'Tiya Apps provides links to software published by independent third-party developers. Downloads are hosted by their respective official GitHub repositories. Tiya Apps does not create, modify, or independently certify third-party binaries.',
    email: 'contact@tiyaapps.pages.dev',
    social: { github: 'https://github.com/tiyaapps/tiya-apps' },
    hero: {
      heading: 'Discover Software Worth Using.',
      subtitle:
        'Explore amazing open-source applications, discover powerful tools, and download software directly from official GitHub releases.',
      primaryCta: { label: 'Explore Applications', href: '/apps' },
      secondaryCta: { label: 'Browse Categories', href: '/categories' },
    },
  });
}

export function getCategories(): CategoryEntry[] {
  const raw = readJsonFile<unknown[]>('content/categories.json', []);
  return raw.map((item) => categorySchema.parse(item));
}

export function getPlatforms(): PlatformEntry[] {
  const raw = readJsonFile<unknown[]>('content/platforms.json', []);
  return raw.map((item) => platformSchema.parse(item));
}

export function getRawApps(): AppEntry[] {
  const appsDir = path.join(ROOT, 'content/apps');
  if (!fs.existsSync(appsDir)) return [];
  const files = fs
    .readdirSync(appsDir)
    .filter((f) => f.endsWith('.json'))
    .sort();
  return files.map((file) => {
    const content = JSON.parse(fs.readFileSync(path.join(appsDir, file), 'utf-8'));
    return appSchema.parse(content);
  });
}

export function getGitHubStatsMap(): Record<string, GitHubStatsData> {
  return readJsonFile<Record<string, GitHubStatsData>>('data/github-stats.json', {});
}

export function getGitHubReleasesMap(): Record<string, GitHubReleaseData> {
  return readJsonFile<Record<string, GitHubReleaseData>>('data/github-releases.json', {});
}

export function getSyncStatus(): SyncStatusData {
  return readJsonFile<SyncStatusData>('data/sync-status.json', {
    lastRunAt: new Date(0).toISOString(),
    totalApps: 0,
    succeeded: 0,
    failed: 0,
    skipped: 0,
    rateLimited: false,
    errors: [],
  });
}

export function getAllApps(): EnrichedApp[] {
  const apps = getRawApps();
  const categories = getCategories();
  const statsMap = getGitHubStatsMap();
  const releasesMap = getGitHubReleasesMap();
  const catById = new Map(categories.map((c) => [c.id, c]));

  return apps.map((app) => ({
    ...app,
    stats: statsMap[app.id] ?? null,
    release: releasesMap[app.id] ?? null,
    categoryInfo: catById.get(app.category) ?? null,
  }));
}

export function getAppBySlug(slug: string): EnrichedApp | undefined {
  return getAllApps().find((app) => app.slug === slug);
}

export function getAppsByCategory(categoryId: string): EnrichedApp[] {
  return getAllApps().filter((app) => app.category === categoryId);
}

export function getDirectoryStats() {
  const apps = getAllApps();
  const categories = getCategories();
  const platforms = getPlatforms();
  const activeCategories = new Set(apps.map((a) => a.category));
  const trackedRepos = apps.filter((a) => a.releaseTracking.enabled).length;
  const totalReleasesWithAssets = apps.filter(
    (a) => a.release && a.release.assets && a.release.assets.length > 0
  ).length;
  return {
    totalApps: apps.length,
    totalCategories: categories.length,
    populatedCategories: activeCategories.size,
    supportedPlatforms: platforms.length,
    trackedRepos,
    totalReleasesWithAssets,
  };
}

export function getRelatedApps(target: EnrichedApp, limit = 4): EnrichedApp[] {
  const others = getAllApps().filter((a) => a.id !== target.id);
  const scored = others.map((app) => {
    let score = 0;
    if (app.category === target.category) score += 5;
    const sharedTags = app.tags.filter((t) => target.tags.includes(t)).length;
    score += sharedTags * 2;
    const sharedPlatforms = app.platforms.filter((p) => target.platforms.includes(p)).length;
    score += sharedPlatforms;
    return { app, score };
  });
  return scored
    .sort((a, b) => b.score - a.score || (b.app.stats?.stars ?? 0) - (a.app.stats?.stars ?? 0))
    .slice(0, limit)
    .map((s) => s.app);
}
