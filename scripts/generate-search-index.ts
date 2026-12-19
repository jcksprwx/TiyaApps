import fs from 'node:fs';
import path from 'node:path';
import { getAllApps } from '../src/utils/catalog';

const ROOT = process.cwd();
const outPath = path.join(ROOT, 'public/data/search-index.json');

const apps = getAllApps().map((app) => ({
  id: app.id,
  slug: app.slug,
  name: app.name,
  tagline: app.tagline,
  description: app.description,
  category: app.category,
  categoryName: app.categoryInfo?.name ?? app.category,
  platforms: app.platforms,
  license: app.license,
  distributionType: app.distributionType,
  features: app.features,
  languages: app.languages,
  tags: app.tags,
  owner: app.repository.owner,
  logo: app.logo,
  stars: app.stats?.stars ?? 0,
  version: app.release?.tagName ?? null,
  publishedAt: app.release?.publishedAt ?? null,
  featured: app.featured,
}));

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(apps, null, 2) + '\n', 'utf-8');
console.log(`Generated search index with ${apps.length} entries at public/data/search-index.json`);
