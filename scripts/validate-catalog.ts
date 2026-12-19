import fs from 'node:fs';
import path from 'node:path';
import { appSchema, categorySchema, platformSchema } from '../src/utils/schema';

const ROOT = process.cwd();

function fail(message: string, errors: string[]) {
  errors.push(message);
}

export function validateCatalog(): { ok: boolean; errors: string[]; appCount: number } {
  const errors: string[] = [];

  const categoriesPath = path.join(ROOT, 'content/categories.json');
  const platformsPath = path.join(ROOT, 'content/platforms.json');
  const appsDir = path.join(ROOT, 'content/apps');

  if (!fs.existsSync(categoriesPath)) {
    fail('Missing content/categories.json', errors);
    return { ok: false, errors, appCount: 0 };
  }
  if (!fs.existsSync(platformsPath)) {
    fail('Missing content/platforms.json', errors);
    return { ok: false, errors, appCount: 0 };
  }
  if (!fs.existsSync(appsDir)) {
    fail('Missing content/apps directory', errors);
    return { ok: false, errors, appCount: 0 };
  }

  const rawCategories = JSON.parse(fs.readFileSync(categoriesPath, 'utf-8')) as unknown[];
  const categoryIds = new Set<string>();
  for (const item of rawCategories) {
    const parsed = categorySchema.safeParse(item);
    if (!parsed.success) {
      fail(`Invalid category: ${parsed.error.message}`, errors);
    } else if (categoryIds.has(parsed.data.id)) {
      fail(`Duplicate category id: ${parsed.data.id}`, errors);
    } else {
      categoryIds.add(parsed.data.id);
    }
  }

  const rawPlatforms = JSON.parse(fs.readFileSync(platformsPath, 'utf-8')) as unknown[];
  const platformIds = new Set<string>();
  for (const item of rawPlatforms) {
    const parsed = platformSchema.safeParse(item);
    if (!parsed.success) {
      fail(`Invalid platform: ${parsed.error.message}`, errors);
    } else if (platformIds.has(parsed.data.id)) {
      fail(`Duplicate platform id: ${parsed.data.id}`, errors);
    } else {
      platformIds.add(parsed.data.id);
    }
  }

  const files = fs
    .readdirSync(appsDir)
    .filter((f) => f.endsWith('.json'))
    .sort();

  const ids = new Set<string>();
  const slugs = new Set<string>();

  for (const file of files) {
    const fullPath = path.join(appsDir, file);
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
    } catch (err) {
      fail(`Invalid JSON in ${file}: ${(err as Error).message}`, errors);
      continue;
    }

    const parsed = appSchema.safeParse(raw);
    if (!parsed.success) {
      fail(`Schema error in ${file}: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`, errors);
      continue;
    }

    const app = parsed.data;
    if (ids.has(app.id)) fail(`Duplicate app id "${app.id}" in ${file}`, errors);
    ids.add(app.id);

    if (slugs.has(app.slug)) fail(`Duplicate app slug "${app.slug}" in ${file}`, errors);
    slugs.add(app.slug);

    if (!categoryIds.has(app.category)) {
      fail(`Unknown category "${app.category}" in ${file}`, errors);
    }

    for (const p of app.platforms) {
      if (!platformIds.has(p)) {
        fail(`Unknown platform "${p}" in ${file}`, errors);
      }
    }

    // Check logo file exists if it is a local path
    if (app.logo.startsWith('/')) {
      const logoDiskPath = path.join(ROOT, 'public', app.logo.replace(/^\//, ''));
      if (!fs.existsSync(logoDiskPath)) {
        fail(`Missing logo asset "${app.logo}" referenced in ${file}`, errors);
      }
    }

    for (const shot of app.screenshots) {
      if (shot.startsWith('/')) {
        const shotDiskPath = path.join(ROOT, 'public', shot.replace(/^\//, ''));
        if (!fs.existsSync(shotDiskPath)) {
          fail(`Missing screenshot asset "${shot}" referenced in ${file}`, errors);
        }
      }
    }

    if (app.repository.url.toLowerCase().startsWith('https://github.com/')) {
      const expectedRepoUrl = `https://github.com/${app.repository.owner}/${app.repository.name}`;
      if (app.repository.url.toLowerCase().replace(/\/$/, '') !== expectedRepoUrl.toLowerCase()) {
        fail(`Repository URL mismatch in ${file}: expected ${expectedRepoUrl}, got ${app.repository.url}`, errors);
      }
    }
  }

  return { ok: errors.length === 0, errors, appCount: files.length };
}

const isDirectRun = import.meta.url.endsWith(process.argv[1]?.replace(/\\/g, '/') ?? '');
if (isDirectRun || process.argv[1]?.includes('validate-catalog')) {
  const result = validateCatalog();
  if (!result.ok) {
    console.error(`Catalog validation failed with ${result.errors.length} error(s):`);
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(`Catalog valid: ${result.appCount} application(s) checked.`);
}
