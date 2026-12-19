export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return value.toLocaleString('en-US');
}

export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Unknown';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatRelativeDate(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Unknown';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays} days ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths} ${diffMonths === 1 ? 'month' : 'months'} ago`;
  const diffYears = Math.floor(diffDays / 365);
  return `${diffYears} ${diffYears === 1 ? 'year' : 'years'} ago`;
}

export function normalizeVersion(tag: string | null | undefined): string {
  if (!tag) return '';
  return tag
    .replace(/^(release[-_]?|audacity[-_]?|v)/i, '')
    .replace(/[-_]?stable$/i, '')
    .trim();
}

export function distributionLabel(type: string): string {
  switch (type) {
    case 'open-source':
      return 'Open Source';
    case 'freeware':
      return 'Freeware';
    case 'source-available':
      return 'Source Available';
    case 'proprietary-freeware':
      return 'Proprietary Freeware';
    default:
      return 'Open Source';
  }
}

export function buildReportIssueUrl(
  repoUrl: string,
  appName: string,
  appSlug: string
): string {
  const title = encodeURIComponent(`[Catalog Correction] ${appName} (${appSlug})`);
  const body = encodeURIComponent(
    `### Application\n- Name: ${appName}\n- Page: /apps/${appSlug}\n\n### What is incorrect?\nDescribe the issue (e.g., outdated link, wrong platform, license mismatch, broken asset).\n\n### Suggested fix\nProvide an official source link if applicable.`
  );
  return `${repoUrl}/issues/new?title=${title}&body=${body}`;
}

export function buildScreenshotIssueUrl(
  repoUrl: string,
  appName: string,
  appSlug: string
): string {
  const title = encodeURIComponent(`[Screenshot] ${appName} (${appSlug})`);
  const body = encodeURIComponent(
    `### Application\n- Name: ${appName}\n- Page: /apps/${appSlug}\n\n### Official Screenshot(s)\nAttach or drag-and-drop PNG/WebP screenshots from the official project here (or link the official source).\n\n### Source / Attribution\nLink to the official repository or website showing where the screenshot came from.`
  );
  return `${repoUrl}/issues/new?title=${title}&body=${body}`;
}
