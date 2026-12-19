import { describe, expect, it } from 'vitest';
import {
  classifyAsset,
  formatBytes,
  groupAssetsByPlatform,
  isSafeGitHubDownloadUrl,
} from '../../src/utils/assets';
import { normalizeRelease } from '../../scripts/sync-releases';
import { getRawApps } from '../../src/utils/catalog';

describe('asset classification and safety', () => {
  it('formats byte sizes cleanly', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB');
  });

  it('classifies Windows, Linux, macOS, and Android assets accurately', () => {
    expect(classifyAsset('App-win-x64.exe')).toMatchObject({
      platform: 'windows',
      arch: 'x64',
      format: 'EXE',
    });
    expect(classifyAsset('App-arm64.msi')).toMatchObject({
      platform: 'windows',
      arch: 'ARM64',
      format: 'MSI',
    });
    expect(classifyAsset('App-x86_64.AppImage')).toMatchObject({
      platform: 'linux',
      arch: 'x64',
      format: 'AppImage',
    });
    expect(classifyAsset('App-amd64.deb')).toMatchObject({
      platform: 'linux',
      arch: 'x64',
      format: 'DEB',
    });
    expect(classifyAsset('App-universal.dmg')).toMatchObject({
      platform: 'macos',
      arch: 'Universal',
      format: 'DMG',
    });
    expect(classifyAsset('OpenTune-arm64-v8a.apk')).toMatchObject({
      platform: 'android',
      arch: 'arm64-v8a',
      format: 'APK',
    });
  });

  it('does not assume generic zip archives are Windows', () => {
    const result = classifyAsset('source-archive.zip');
    expect(result.platform).toBe('other');
  });

  it('supports curated asset overrides', () => {
    const result = classifyAsset('custom-bundle.zip', '', ['linux'], [
      { match: 'custom-bundle', platform: 'linux', arch: 'x64', format: 'ZIP', label: 'Linux Portable' },
    ]);
    expect(result).toMatchObject({
      platform: 'linux',
      arch: 'x64',
      format: 'ZIP',
      label: 'Linux Portable',
    });
  });

  it('validates official GitHub download URLs only', () => {
    expect(isSafeGitHubDownloadUrl('https://github.com/org/repo/releases/download/v1/app.exe')).toBe(true);
    expect(isSafeGitHubDownloadUrl('https://objects.githubusercontent.com/some/file')).toBe(true);
    expect(isSafeGitHubDownloadUrl('http://github.com/insecure.exe')).toBe(false);
    expect(isSafeGitHubDownloadUrl('https://evil-mirror.example/app.exe')).toBe(false);
  });

  it('normalizes release payloads and filters untrusted URLs', () => {
    const app = getRawApps()[0];
    const rel = normalizeRelease(
      app,
      {
        tag_name: 'v1.0.0',
        name: 'Release 1.0.0',
        published_at: '2026-12-01T00:00:00Z',
        prerelease: false,
        draft: false,
        html_url: `${app.repository.url}/releases/tag/v1.0.0`,
        body: 'Initial release',
        assets: [
          {
            name: 'app-universal.apk',
            size: 1234567,
            content_type: 'application/vnd.android.package-archive',
            browser_download_url: `${app.repository.url}/releases/download/v1.0.0/app-universal.apk`,
            download_count: 10,
          },
          {
            name: 'evil.exe',
            size: 100,
            content_type: 'application/octet-stream',
            browser_download_url: 'https://untrusted.example/evil.exe',
          },
        ],
      },
      '2026-12-19T00:00:00Z'
    );
    expect(rel.assets).toHaveLength(1);
    expect(rel.assets[0].platform).toBe('android');

    const grouped = groupAssetsByPlatform(rel.assets);
    expect(grouped.android).toHaveLength(1);
  });
});
