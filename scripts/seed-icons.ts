import fs from 'node:fs';
import path from 'node:path';

const logosDir = path.join(process.cwd(), 'public/assets/logos');
fs.mkdirSync(logosDir, { recursive: true });

const icons: Array<{ slug: string; abbr: string; c1: string; c2: string }> = [
  { slug: 'opentune', abbr: 'OT', c1: '#ec4899', c2: '#8b5cf6' },
  { slug: 'vlc', abbr: 'VL', c1: '#f97316', c2: '#ea580c' },
  { slug: 'obs-studio', abbr: 'OB', c1: '#334155', c2: '#0f172a' },
  { slug: 'sharex', abbr: 'SX', c1: '#0284c7', c2: '#0369a1' },
  { slug: '7zip', abbr: '7Z', c1: '#1e293b', c2: '#475569' },
  { slug: 'powertoys', abbr: 'PT', c1: '#2563eb', c2: '#06b6d4' },
  { slug: 'krita', abbr: 'KR', c1: '#c026d3', c2: '#3b82f6' },
  { slug: 'audacity', abbr: 'AU', c1: '#1d4ed8', c2: '#eab308' },
  { slug: 'qbittorrent', abbr: 'qB', c1: '#0284c7', c2: '#38bdf8' },
  { slug: 'localsend', abbr: 'LS', c1: '#0d9488', c2: '#14b8a6' },
  { slug: 'handbrake', abbr: 'HB', c1: '#dc2626', c2: '#f59e0b' },
  { slug: 'keepassxc', abbr: 'KP', c1: '#15803d', c2: '#22c55e' },
  { slug: 'notepad-plus-plus', abbr: 'N+', c1: '#16a34a', c2: '#4ade80' },
  { slug: 'godot', abbr: 'GD', c1: '#2563eb', c2: '#4f46e5' },
  { slug: 'rustdesk', abbr: 'RD', c1: '#0ea5e9', c2: '#6366f1' },
  { slug: 'neovim', abbr: 'NV', c1: '#059669', c2: '#2563eb' },
  { slug: 'drawio-desktop', abbr: 'DO', c1: '#ea580c', c2: '#fb923c' },
  { slug: 'vscodium', abbr: 'VC', c1: '#2563eb', c2: '#38bdf8' },
  { slug: 'syncthing', abbr: 'ST', c1: '#0284c7', c2: '#06b6d4' },
  { slug: 'koreader', abbr: 'KO', c1: '#4f46e5', c2: '#7c3aed' },
  { slug: 'ankidroid', abbr: 'AD', c1: '#0284c7', c2: '#6366f1' },
];

for (const { slug, abbr, c1, c2 } of icons) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none">
  <defs>
    <linearGradient id="g-${slug}" x1="0" y1="0" x2="96" y2="96" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="88" height="88" rx="22" fill="url(#g-${slug})"/>
  <rect x="8" y="8" width="80" height="80" rx="18" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
  <text x="48" y="59" text-anchor="middle" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="34" font-weight="800" letter-spacing="-0.04em" fill="#ffffff">${abbr}</text>
</svg>
`;
  fs.writeFileSync(path.join(logosDir, `${slug}.svg`), svg, 'utf-8');
}

console.log(`Generated ${icons.length} vector app icons.`);
