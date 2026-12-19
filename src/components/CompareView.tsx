import { useEffect, useState } from 'react';
import { ExternalLink, GitCompare, Plus, Trash2 } from 'lucide-react';
import type { EnrichedApp } from '../utils/schema';
import { getCompareList, setCompareList } from '../utils/client-store';
import { formatDate, formatNumber } from '../utils/format';
import { PlatformBadges } from './PlatformBadges';
import { LanguageBadge } from './LanguageBadge';

interface CompareViewProps {
  apps: EnrichedApp[];
}

export function CompareView({ apps }: CompareViewProps) {
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [addSlug, setAddSlug] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('apps');
    if (fromUrl) {
      const valid = fromUrl
        .split(',')
        .map((s) => s.trim())
        .filter((s) => apps.some((a) => a.slug === s))
        .slice(0, 4);
      setSelectedSlugs(valid);
      setCompareList(valid);
    } else {
      const stored = getCompareList().filter((s) => apps.some((a) => a.slug === s));
      setSelectedSlugs(stored.length > 0 ? stored : apps.slice(0, 2).map((a) => a.slug));
    }
  }, [apps]);

  const selectedApps = selectedSlugs
    .map((slug) => apps.find((a) => a.slug === slug))
    .filter((a): a is EnrichedApp => Boolean(a));

  const availableToAdd = apps.filter((a) => !selectedSlugs.includes(a.slug));

  function updateSelection(next: string[]) {
    setSelectedSlugs(next);
    setCompareList(next);
    const url = next.length
      ? `${window.location.pathname}?apps=${next.join(',')}`
      : window.location.pathname;
    window.history.replaceState({}, '', url);
  }

  function handleAdd() {
    if (!addSlug || selectedSlugs.includes(addSlug) || selectedSlugs.length >= 4) return;
    updateSelection([...selectedSlugs, addSlug]);
    setAddSlug('');
  }

  function handleRemove(slug: string) {
    updateSelection(selectedSlugs.filter((s) => s !== slug));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
          <GitCompare className="h-4 w-4 text-indigo-500" aria-hidden="true" />
          <span>Compare up to 4 applications side-by-side ({selectedApps.length}/4 selected)</span>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={addSlug}
            onChange={(e) => setAddSlug(e.target.value)}
            disabled={selectedApps.length >= 4}
            aria-label="Choose an application to add"
            className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)] disabled:opacity-50"
          >
            <option value="">Add an application...</option>
            {availableToAdd.map((app) => (
              <option key={app.id} value={app.slug}>
                {app.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAdd}
            disabled={!addSlug || selectedApps.length >= 4}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {selectedApps.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-12 text-center">
          <p className="text-base font-semibold text-[var(--text)]">No applications selected</p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Use the selector above or click the Compare icon on any app card.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] shadow-[var(--shadow-card)]">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)]/60">
                <th className="w-44 p-4 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Field
                </th>
                {selectedApps.map((app) => (
                  <th key={app.id} className="p-4 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <a href={`/apps/${app.slug}`} className="flex items-center gap-2.5 group">
                        <img
                          src={app.logo}
                          alt={`${app.name} icon`}
                          width={36}
                          height={36}
                          className="h-9 w-9 rounded-lg border border-[var(--border)]"
                        />
                        <div>
                          <div className="font-semibold text-[var(--text)] group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
                            {app.name}
                          </div>
                          <div className="text-xs font-normal text-[var(--text-muted)]">
                            {app.categoryInfo?.name ?? app.category}
                          </div>
                        </div>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRemove(app.slug)}
                        aria-label={`Remove ${app.name}`}
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              <tr>
                <td className="p-4 font-medium text-[var(--text-muted)]">Platforms</td>
                {selectedApps.map((app) => (
                  <td key={app.id} className="p-4">
                    <PlatformBadges platforms={app.platforms} showLabels size="md" />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[var(--text-muted)]">Languages</td>
                {selectedApps.map((app) => (
                  <td key={app.id} className="p-4">
                    <LanguageBadge languages={app.languages} limit={3} size="md" />
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[var(--text-muted)]">License</td>
                {selectedApps.map((app) => (
                  <td key={app.id} className="p-4 font-medium text-[var(--text)]">
                    {app.license}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[var(--text-muted)]">GitHub Stars</td>
                {selectedApps.map((app) => (
                  <td key={app.id} className="p-4 font-medium tabular-nums text-[var(--text)]">
                    {app.stats ? formatNumber(app.stats.stars) : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[var(--text-muted)]">Latest Version</td>
                {selectedApps.map((app) => (
                  <td key={app.id} className="p-4 font-mono text-xs text-[var(--text)]">
                    {app.release?.tagName ?? 'No GH release'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[var(--text-muted)]">Release Date</td>
                {selectedApps.map((app) => (
                  <td key={app.id} className="p-4 text-[var(--text-secondary)]">
                    {app.release?.publishedAt ? formatDate(app.release.publishedAt) : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[var(--text-muted)]">Release Assets</td>
                {selectedApps.map((app) => (
                  <td key={app.id} className="p-4 text-[var(--text-secondary)]">
                    {app.release?.assets?.length
                      ? `${app.release.assets.length} file(s)`
                      : 'Official repo/site'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[var(--text-muted)]">Key Features</td>
                {selectedApps.map((app) => (
                  <td key={app.id} className="p-4 align-top">
                    <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
                      {app.features.slice(0, 4).map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-medium text-[var(--text-muted)]">Links</td>
                {selectedApps.map((app) => (
                  <td key={app.id} className="p-4">
                    <div className="flex flex-col gap-1.5 text-xs">
                      <a
                        href={app.repository.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-300"
                      >
                        GitHub Repo <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                      {app.website && (
                        <a
                          href={app.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:underline"
                        >
                          Website <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
