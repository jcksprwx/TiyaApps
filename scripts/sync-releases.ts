import fs from 'node:fs';
import path from 'node:path';
import { appSchema } from '../src/utils/schema';
import type {
  AppEntry,
  GitHubReleaseData,
  GitHubStatsData,
  ReleaseAsset,
  SyncStatusData,
} from '../src/utils/schema';
import { classifyAsset, formatBytes, isSafeGitHubDownloadUrl } from '../src/utils/assets';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data');
const STATS_FILE = path.join(DATA_DIR, 'github-stats.json');
const RELEASES_FILE = path.join(DATA_DIR, 'github-releases.json');
const STATUS_FILE = path.join(DATA_DIR, 'sync-status.json');

interface GitHubRepoResponse {
  full_name: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  subscribers_count?: number;
  description: string | null;
  license: { spdx_id: string | null } | null;
  language?: string | null;
  default_branch: string;
  html_url: string;
  pushed_at: string | null;
  archived: boolean;
}

interface GitHubReleaseResponse {
  tag_name: string;
  name: string | null;
  published_at: string | null;
  prerelease: boolean;
  draft: boolean;
  html_url: string;
  body: string | null;
  assets: Array<{
    name: string;
    size: number;
    content_type: string;
    browser_download_url: string;
    download_count?: number;
  }>;
}

function readJson<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const next = JSON.stringify(data, null, 2) + '\n';
  if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf-8') === next) {
    return;
  }
  fs.writeFileSync(filePath, next, 'utf-8');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(
  url: string,
  headers: Record<string, string>,
  retries = 3
): Promise<Response> {
  let attempt = 0;
  while (true) {
    const res = await fetch(url, { headers });
    if (res.status === 429 || (res.status === 403 && res.headers.get('retry-after'))) {
      const retryAfter = Number(res.headers.get('retry-after') ?? 0);
      if (attempt < retries && retryAfter <= 60) {
        await sleep(Math.max(1000, retryAfter * 1000));
        attempt++;
        continue;
      }
      return res;
    }
    if (res.status >= 500 && attempt < retries) {
      await sleep(Math.pow(2, attempt) * 1000);
      attempt++;
      continue;
    }
    return res;
  }
}

export function normalizeRelease(
  app: AppEntry,
  rel: GitHubReleaseResponse,
  syncedAt: string
): GitHubReleaseData {
  const assets: ReleaseAsset[] = (rel.assets ?? [])
    .filter((asset) => isSafeGitHubDownloadUrl(asset.browser_download_url))
    .map((asset) => {
      const classified = classifyAsset(
        asset.name,
        asset.content_type ?? '',
        app.platforms,
        app.releaseTracking.assetOverrides
      );
      return {
        name: asset.name,
        size: asset.size,
        sizeFormatted: formatBytes(asset.size),
        contentType: asset.content_type ?? 'application/octet-stream',
        downloadUrl: asset.browser_download_url,
        downloadCount: asset.download_count ?? 0,
        platform: classified.platform,
        arch: classified.arch,
        format: classified.format,
        label: classified.label,
      };
    });

  return {
    appId: app.id,
    repo: `${app.repository.owner}/${app.repository.name}`,
    tagName: rel.tag_name,
    name: rel.name ?? rel.tag_name,
    publishedAt: rel.published_at,
    prerelease: Boolean(rel.prerelease),
    htmlUrl: rel.html_url,
    body: (rel.body ?? '').slice(0, 12000),
    assets,
    lastSyncedAt: syncedAt,
    error: null,
  };
}

export async function syncAll(): Promise<SyncStatusData> {
  const token = process.env.GITHUB_TOKEN ?? '';
  const baseHeaders: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'TiyaApps-CatalogSync/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) {
    baseHeaders.Authorization = `Bearer ${token}`;
  }

  const appsDir = path.join(ROOT, 'content/apps');
  const files = fs
    .readdirSync(appsDir)
    .filter((f) => f.endsWith('.json'))
    .sort();
  const apps = files.map((file) =>
    appSchema.parse(JSON.parse(fs.readFileSync(path.join(appsDir, file), 'utf-8')))
  );

  const prevStats = readJson<Record<string, GitHubStatsData>>(STATS_FILE, {});
  const prevReleases = readJson<Record<string, GitHubReleaseData>>(RELEASES_FILE, {});
  const nextStats: Record<string, GitHubStatsData> = { ...prevStats };
  const nextReleases: Record<string, GitHubReleaseData> = { ...prevReleases };

  const status: SyncStatusData = {
    lastRunAt: new Date().toISOString(),
    totalApps: apps.length,
    succeeded: 0,
    failed: 0,
    skipped: 0,
    rateLimited: false,
    errors: [],
  };

  for (const app of apps) {
    const repoKey = `${app.repository.owner}/${app.repository.name}`;
    if (!app.releaseTracking.enabled) {
      status.skipped++;
      continue;
    }

    const syncedAt = new Date().toISOString();
    try {
      const statsHeaders = { ...baseHeaders };
      const existingStat = prevStats[app.id];
      if (existingStat?.etag) {
        statsHeaders['If-None-Match'] = existingStat.etag;
      }

      const repoRes = await fetchWithRetry(
        `https://api.github.com/repos/${repoKey}`,
        statsHeaders
      );

      if (repoRes.status === 403 && repoRes.headers.get('x-ratelimit-remaining') === '0') {
        status.rateLimited = true;
        status.failed++;
        status.errors.push({
          appId: app.id,
          repo: repoKey,
          message: 'GitHub API rate limit exhausted; preserving cached data.',
        });
        console.warn(`[rate-limit] Stopped syncing remaining repos after ${repoKey}`);
        break;
      }

      if (repoRes.status === 304 && existingStat) {
        nextStats[app.id] = { ...existingStat, lastSyncedAt: syncedAt, error: null };
      } else if (repoRes.ok) {
        const repoData = (await repoRes.json()) as GitHubRepoResponse;
        nextStats[app.id] = {
          appId: app.id,
          repo: repoData.full_name ?? repoKey,
          stars: repoData.stargazers_count,
          forks: repoData.forks_count,
          openIssues: repoData.open_issues_count,
          watchers: repoData.subscribers_count ?? 0,
          description: repoData.description,
          licenseSpdx:
            repoData.license?.spdx_id && repoData.license.spdx_id !== 'NOASSERTION'
              ? repoData.license.spdx_id
              : null,
          primaryLanguage: repoData.language ?? null,
          defaultBranch: repoData.default_branch,
          htmlUrl: repoData.html_url,
          pushedAt: repoData.pushed_at,
          archived: Boolean(repoData.archived),
          lastSyncedAt: syncedAt,
          etag: repoRes.headers.get('etag'),
          error: null,
        };
      } else {
        throw new Error(`Repo API returned HTTP ${repoRes.status}`);
      }

      // Fetch release
      const releaseUrl = app.releaseTracking.includePrereleases
        ? `https://api.github.com/repos/${repoKey}/releases?per_page=10`
        : `https://api.github.com/repos/${repoKey}/releases/latest`;

      const relRes = await fetchWithRetry(releaseUrl, baseHeaders);
      if (relRes.status === 404) {
        nextReleases[app.id] = {
          appId: app.id,
          repo: repoKey,
          tagName: null,
          name: null,
          publishedAt: null,
          prerelease: false,
          htmlUrl: `${app.repository.url}/releases`,
          body: '',
          assets: [],
          lastSyncedAt: syncedAt,
          error: null,
        };
      } else if (relRes.status === 403 && relRes.headers.get('x-ratelimit-remaining') === '0') {
        status.rateLimited = true;
        status.errors.push({
          appId: app.id,
          repo: repoKey,
          message: 'GitHub API rate limit exhausted during release fetch.',
        });
        break;
      } else if (relRes.ok) {
        const body = await relRes.json();
        const selected: GitHubReleaseResponse | undefined = Array.isArray(body)
          ? body.find((r: GitHubReleaseResponse) => !r.draft)
          : body;
        if (selected && !selected.draft) {
          nextReleases[app.id] = normalizeRelease(app, selected, syncedAt);
        } else {
          nextReleases[app.id] = {
            appId: app.id,
            repo: repoKey,
            tagName: null,
            name: null,
            publishedAt: null,
            prerelease: false,
            htmlUrl: `${app.repository.url}/releases`,
            body: '',
            assets: [],
            lastSyncedAt: syncedAt,
            error: null,
          };
        }
      } else {
        throw new Error(`Release API returned HTTP ${relRes.status}`);
      }

      status.succeeded++;
      console.log(`[ok] ${app.id} (${repoKey}) -> ${nextReleases[app.id]?.tagName ?? 'no-release'}`);
    } catch (err) {
      status.failed++;
      const message = (err as Error).message;
      status.errors.push({ appId: app.id, repo: repoKey, message });
      console.warn(`[fail] ${app.id} (${repoKey}): ${message} (preserving cached data)`);
    }
  }

  writeJson(STATS_FILE, nextStats);
  writeJson(RELEASES_FILE, nextReleases);
  writeJson(STATUS_FILE, status);

  return status;
}

if (process.argv[1]?.includes('sync-releases')) {
  syncAll().then((status) => {
    console.log(
      `Sync finished: ${status.succeeded} succeeded, ${status.failed} failed, ${status.skipped} skipped.`
    );
  });
}
