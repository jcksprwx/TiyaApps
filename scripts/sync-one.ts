import fs from 'node:fs';
import path from 'node:path';
import { appSchema } from '../src/utils/schema';
import { normalizeRelease } from './sync-releases';

const slugs = process.argv.slice(2);
if (slugs.length === 0) {
  console.error('Usage: tsx scripts/sync-one.ts <slug1> [slug2...]');
  process.exit(1);
}

async function main() {
  const headers: Record<string, string> = {
    'User-Agent': 'TiyaApps-CatalogSync/1.0',
    Accept: 'application/vnd.github+json',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const statsPath = path.join(process.cwd(), 'data/github-stats.json');
  const relPath = path.join(process.cwd(), 'data/github-releases.json');
  const stats = JSON.parse(fs.readFileSync(statsPath, 'utf-8'));
  const releases = JSON.parse(fs.readFileSync(relPath, 'utf-8'));
  const syncedAt = new Date().toISOString();

  for (const slug of slugs) {
    const app = appSchema.parse(
      JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content/apps', `${slug}.json`), 'utf-8'))
    );
    const key = `${app.repository.owner}/${app.repository.name}`;
    const repoRes = await fetch(`https://api.github.com/repos/${key}`, { headers });
    if (!repoRes.ok) {
      console.warn(`[fail] repo ${key}: HTTP ${repoRes.status}`);
      continue;
    }
    const repo = await repoRes.json();

    const relRes = await fetch(`https://api.github.com/repos/${key}/releases/latest`, { headers });
    if (!relRes.ok) {
      console.warn(`[fail] release ${key}: HTTP ${relRes.status}`);
      continue;
    }
    const rel = await relRes.json();

    stats[app.id] = {
      appId: app.id,
      repo: repo.full_name,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      openIssues: repo.open_issues_count,
      watchers: repo.subscribers_count ?? 0,
      description: repo.description,
      licenseSpdx:
        repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION'
          ? repo.license.spdx_id
          : null,
      primaryLanguage: repo.language ?? null,
      defaultBranch: repo.default_branch,
      htmlUrl: repo.html_url,
      pushedAt: repo.pushed_at,
      archived: Boolean(repo.archived),
      lastSyncedAt: syncedAt,
      etag: repoRes.headers.get('etag'),
      error: null,
    };
    releases[app.id] = normalizeRelease(app, rel, syncedAt);
    console.log(`[ok] ${app.id} -> ${releases[app.id].tagName} | assets: ${releases[app.id].assets.length}`);
  }

  fs.writeFileSync(statsPath, JSON.stringify(stats, null, 2) + '\n', 'utf-8');
  fs.writeFileSync(relPath, JSON.stringify(releases, null, 2) + '\n', 'utf-8');
}

main();
