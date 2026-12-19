import fs from 'node:fs';
import path from 'node:path';
import { getRawApps } from '../src/utils/catalog';

const ROOT = process.cwd();
const apps = getRawApps();
const missing: string[] = [];

for (const app of apps) {
  for (const assetPath of [app.logo, ...app.screenshots]) {
    if (assetPath.startsWith('/')) {
      const diskPath = path.join(ROOT, 'public', assetPath.replace(/^\//, ''));
      if (!fs.existsSync(diskPath)) {
        missing.push(`${app.id}: ${assetPath}`);
      }
    }
  }
}

if (missing.length > 0) {
  console.error('Missing local assets:');
  for (const m of missing) console.error(`  - ${m}`);
  process.exit(1);
}

console.log(`All local assets verified for ${apps.length} app(s).`);
