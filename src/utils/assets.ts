import type { PlatformId, ReleaseAsset } from './schema';

export interface AssetOverride {
  match: string;
  platform: PlatformId;
  arch?: string;
  format?: string;
  label?: string;
}

export interface AssetClassification {
  platform: PlatformId | 'other';
  arch: string;
  format: string;
  label: string;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, i);
  const formatted = value >= 10 || i === 0 ? value.toFixed(0) : value.toFixed(1).replace(/\.0$/, '');
  return `${formatted} ${units[i]}`;
}

export function detectArch(filename: string): string {
  const lower = filename.toLowerCase();
  if (/universal|fat/.test(lower)) return 'Universal';
  if (/arm64-v8a/.test(lower)) return 'arm64-v8a';
  if (/armeabi-v7a/.test(lower)) return 'armeabi-v7a';
  if (/x86_64|amd64|win64|win-x64|x64(?!\w)/.test(lower)) return 'x64';
  if (/aarch64|arm64/.test(lower)) return 'ARM64';
  if (/i686|i386|win32|x86(?!_64)/.test(lower)) return 'x86';
  return 'Any';
}

export function classifyAsset(
  filename: string,
  contentType = '',
  supportedPlatforms: PlatformId[] = [],
  overrides: AssetOverride[] = []
): AssetClassification {
  const lower = filename.toLowerCase();

  for (const ov of overrides) {
    if (lower.includes(ov.match.toLowerCase())) {
      const arch = ov.arch ?? detectArch(filename);
      const format = ov.format ?? filename.split('.').pop()?.toUpperCase() ?? 'FILE';
      return {
        platform: ov.platform,
        arch,
        format,
        label: ov.label ?? `${platformLabel(ov.platform)} ${arch !== 'Any' ? arch : ''} ${format}`.trim(),
      };
    }
  }

  // Skip checksums, signatures, source metadata
  if (/\.(sha256|sha512|sha1|md5|asc|sig|txt|blockmap|zsync)$/.test(lower) || /checksum|sha256/.test(lower)) {
    return { platform: 'other', arch: 'Any', format: 'CHECKSUM', label: 'Checksum / Verification' };
  }

  const arch = detectArch(filename);

  // Android
  if (lower.endsWith('.apk') || contentType.includes('android.package-archive')) {
    return {
      platform: 'android',
      arch: arch === 'Any' ? 'Universal' : arch,
      format: 'APK',
      label: `Android ${arch !== 'Any' ? arch : 'Universal'} APK`,
    };
  }

  // macOS
  if (lower.endsWith('.dmg')) {
    return {
      platform: 'macos',
      arch,
      format: 'DMG',
      label: `macOS ${arch !== 'Any' ? arch + ' ' : ''}DMG`,
    };
  }
  if (lower.endsWith('.pkg') && (/mac|darwin|osx/.test(lower) || supportedPlatforms.includes('macos'))) {
    return {
      platform: 'macos',
      arch,
      format: 'PKG',
      label: `macOS ${arch !== 'Any' ? arch + ' ' : ''}Installer`,
    };
  }

  // Linux
  if (lower.endsWith('.appimage')) {
    return {
      platform: 'linux',
      arch,
      format: 'AppImage',
      label: `Linux ${arch !== 'Any' ? arch + ' ' : ''}AppImage`,
    };
  }
  if (lower.endsWith('.deb')) {
    return {
      platform: 'linux',
      arch,
      format: 'DEB',
      label: `Linux ${arch !== 'Any' ? arch + ' ' : ''}DEB`,
    };
  }
  if (lower.endsWith('.rpm')) {
    return {
      platform: 'linux',
      arch,
      format: 'RPM',
      label: `Linux ${arch !== 'Any' ? arch + ' ' : ''}RPM`,
    };
  }
  if (lower.endsWith('.flatpak')) {
    return {
      platform: 'linux',
      arch,
      format: 'Flatpak',
      label: `Linux Flatpak`,
    };
  }
  if (lower.endsWith('.snap')) {
    return {
      platform: 'linux',
      arch,
      format: 'Snap',
      label: `Linux Snap`,
    };
  }

  // Windows
  if (lower.endsWith('.msi')) {
    return {
      platform: 'windows',
      arch,
      format: 'MSI',
      label: `Windows ${arch !== 'Any' ? arch + ' ' : ''}MSI Installer`,
    };
  }
  if (lower.endsWith('.exe')) {
    const portable = /portable/.test(lower) ? 'Portable ' : '';
    return {
      platform: 'windows',
      arch,
      format: 'EXE',
      label: `Windows ${arch !== 'Any' ? arch + ' ' : ''}${portable}Installer`,
    };
  }
  if (lower.endsWith('.msix') || lower.endsWith('.appxbundle')) {
    return {
      platform: 'windows',
      arch,
      format: 'MSIX',
      label: `Windows ${arch !== 'Any' ? arch + ' ' : ''}MSIX Package`,
    };
  }

  // Archives — only assign a platform when the filename explicitly indicates it
  if (/\.(zip|7z|tar\.gz|tgz|tar\.xz|txz|tar\.bz2)$/.test(lower)) {
    const ext = lower.endsWith('.tar.gz')
      ? 'TAR.GZ'
      : lower.endsWith('.tar.xz')
        ? 'TAR.XZ'
        : lower.endsWith('.tar.bz2')
          ? 'TAR.BZ2'
          : filename.split('.').pop()?.toUpperCase() ?? 'ARCHIVE';

    if (/win|windows|msvc|mingw/.test(lower)) {
      return {
        platform: 'windows',
        arch,
        format: ext,
        label: `Windows ${arch !== 'Any' ? arch + ' ' : ''}Portable (${ext})`,
      };
    }
    if (/mac|darwin|osx|apple/.test(lower)) {
      return {
        platform: 'macos',
        arch,
        format: ext,
        label: `macOS ${arch !== 'Any' ? arch + ' ' : ''}Archive (${ext})`,
      };
    }
    if (/linux|ubuntu|fedora|debian|gnu/.test(lower)) {
      return {
        platform: 'linux',
        arch,
        format: ext,
        label: `Linux ${arch !== 'Any' ? arch + ' ' : ''}Archive (${ext})`,
      };
    }
    if (/android/.test(lower)) {
      return {
        platform: 'android',
        arch,
        format: ext,
        label: `Android Archive (${ext})`,
      };
    }
    return {
      platform: 'other',
      arch,
      format: ext,
      label: `Archive (${ext})`,
    };
  }

  return {
    platform: 'other',
    arch,
    format: filename.split('.').pop()?.toUpperCase() ?? 'FILE',
    label: filename,
  };
}

export function platformLabel(platform: PlatformId | 'other'): string {
  switch (platform) {
    case 'windows':
      return 'Windows';
    case 'linux':
      return 'Linux';
    case 'macos':
      return 'macOS';
    case 'android':
      return 'Android';
    default:
      return 'Other Files';
  }
}

export function isSafeGitHubDownloadUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'github.com' ||
        parsed.hostname === 'objects.githubusercontent.com' ||
        parsed.hostname.endsWith('.githubusercontent.com'))
    );
  } catch {
    return false;
  }
}

export function groupAssetsByPlatform(assets: ReleaseAsset[]): Record<string, ReleaseAsset[]> {
  const groups: Record<string, ReleaseAsset[]> = {};
  const order: Array<PlatformId | 'other'> = ['windows', 'macos', 'linux', 'android', 'other'];
  for (const key of order) {
    const items = assets.filter((a) => a.platform === key && a.format !== 'CHECKSUM');
    if (items.length > 0) {
      groups[key] = items;
    }
  }
  return groups;
}
