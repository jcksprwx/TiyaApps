import { z } from 'zod';

export const platformIdSchema = z.enum(['windows', 'linux', 'macos', 'android']);
export type PlatformId = z.infer<typeof platformIdSchema>;

export const distributionTypeSchema = z.enum([
  'open-source',
  'freeware',
  'source-available',
  'proprietary-freeware',
]);
export type DistributionType = z.infer<typeof distributionTypeSchema>;

export const assetOverrideSchema = z.object({
  match: z.string().min(1),
  platform: platformIdSchema,
  arch: z.string().min(1).optional(),
  format: z.string().min(1).optional(),
  label: z.string().min(1).optional(),
});

export const appSchema = z.object({
  id: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, 'id must be lowercase alphanumeric with hyphens'),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, 'slug must be lowercase alphanumeric with hyphens'),
  name: z.string().min(1),
  tagline: z.string().min(1),
  description: z.string().min(10),
  longDescription: z.string().min(20),
  repository: z.object({
    owner: z.string().min(1),
    name: z.string().min(1),
    url: z
      .string()
      .url()
      .refine((v) => v.startsWith('https://github.com/'), 'Must be a https://github.com/ URL'),
  }),
  website: z
    .string()
    .refine((v) => v === '' || /^https?:\/\/.+/.test(v), 'Must be empty or a valid http(s) URL'),
  logo: z.string().min(1),
  screenshots: z.array(z.string().min(1)).default([]),
  videoPreview: z
    .string()
    .refine((v) => v === '' || /^https?:\/\/.+/.test(v), 'Must be empty or a valid http(s) URL')
    .optional(),
  category: z.string().min(1),
  platforms: z.array(platformIdSchema).min(1),
  license: z.string().min(1),
  licenseUrl: z
    .string()
    .refine((v) => v === '' || /^https?:\/\/.+/.test(v), 'Must be empty or a valid http(s) URL')
    .optional(),
  distributionType: distributionTypeSchema.default('open-source'),
  languages: z.array(z.string().min(1)).default([]),
  features: z.array(z.string().min(1)).min(1),
  tags: z.array(z.string().min(1)).default([]),
  systemRequirements: z.array(z.string().min(1)).default([]),
  installationNotes: z.string().optional(),
  featured: z.boolean().default(false),
  recommended: z.boolean().default(false),
  addedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'addedAt must be YYYY-MM-DD'),
  status: z.enum(['active', 'archived', 'discontinued']).default('active'),
  releaseTracking: z.object({
    enabled: z.boolean(),
    includePrereleases: z.boolean().default(false),
    assetOverrides: z.array(assetOverrideSchema).optional(),
  }),
});

export type AppEntry = z.infer<typeof appSchema>;

export const categorySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  icon: z.string().min(1),
  color: z.string().min(1),
});
export type CategoryEntry = z.infer<typeof categorySchema>;

export const platformSchema = z.object({
  id: platformIdSchema,
  name: z.string().min(1),
  shortName: z.string().min(1),
  description: z.string().min(1),
});
export type PlatformEntry = z.infer<typeof platformSchema>;

export interface ReleaseAsset {
  name: string;
  size: number;
  sizeFormatted: string;
  contentType: string;
  downloadUrl: string;
  downloadCount: number;
  platform: PlatformId | 'other';
  arch: string;
  format: string;
  label: string;
  sha256?: string;
}

export interface GitHubReleaseData {
  appId: string;
  repo: string;
  tagName: string | null;
  name: string | null;
  publishedAt: string | null;
  prerelease: boolean;
  htmlUrl: string;
  body: string;
  assets: ReleaseAsset[];
  lastSyncedAt: string;
  error?: string | null;
}

export interface GitHubStatsData {
  appId: string;
  repo: string;
  stars: number;
  forks: number;
  openIssues: number;
  watchers?: number;
  description: string | null;
  licenseSpdx: string | null;
  primaryLanguage?: string | null;
  defaultBranch: string;
  htmlUrl: string;
  pushedAt: string | null;
  archived: boolean;
  lastSyncedAt: string;
  etag?: string | null;
  error?: string | null;
}

export interface SyncStatusData {
  lastRunAt: string;
  totalApps: number;
  succeeded: number;
  failed: number;
  skipped: number;
  rateLimited: boolean;
  errors: Array<{ appId: string; repo: string; message: string }>;
}

export interface EnrichedApp extends AppEntry {
  stats: GitHubStatsData | null;
  release: GitHubReleaseData | null;
  categoryInfo: CategoryEntry | null;
}
