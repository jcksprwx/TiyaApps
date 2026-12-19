import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ExternalLink, Image as ImageIcon, Maximize2, X } from 'lucide-react';

interface ScreenshotGalleryProps {
  appName: string;
  screenshots: string[];
  repoUrl: string;
  website?: string;
  contributeUrl: string;
}

export function ScreenshotGallery({
  appName,
  screenshots,
  repoUrl,
  website,
  contributeUrl,
}: ScreenshotGalleryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveIndex(null);
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % screenshots.length
        );
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + screenshots.length) % screenshots.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, screenshots.length]);

  if (screenshots.length === 0) {
    return (
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-[var(--text)]">Screenshots</h2>
          <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]">
            Preview
          </span>
        </div>

        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/45 px-6 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] shadow-sm">
            <ImageIcon className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3.5 text-sm font-semibold text-[var(--text)]">
            No screenshots added for {appName} yet
          </p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
            We only publish verified screenshots from the official project. Visit the upstream repository or website to preview the interface, or contribute a screenshot via GitHub.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <a
              href={repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500"
            >
              <span>View on GitHub</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text)] transition-colors hover:border-indigo-500/40"
              >
                <span>Official Website</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            <a
              href={contributeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center rounded-lg border border-[var(--border)] px-3.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text)]"
            >
              Submit Screenshot
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-card)]">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-[var(--text)]">Screenshots</h2>
        <span className="text-xs text-[var(--text-muted)]">
          {screenshots.length} {screenshots.length === 1 ? 'image' : 'images'} · Click to enlarge
        </span>
      </div>

      <div
        className={[
          'grid gap-4',
          screenshots.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2',
        ].join(' ')}
      >
        {screenshots.map((src, index) => (
          <button
            key={src}
            type="button"
            onClick={() => setActiveIndex(index)}
            aria-label={`Open ${appName} screenshot ${index + 1} in fullscreen`}
            className="group relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <img
              src={src}
              alt={`${appName} screenshot ${index + 1}`}
              loading="lazy"
              className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <span className="pointer-events-none absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-black/60 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {activeIndex !== null && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`${appName} screenshot viewer`}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setActiveIndex(null)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="relative z-10 flex w-full max-w-5xl flex-col items-center"
            >
              <div className="mb-3 flex w-full items-center justify-between text-white">
                <span className="text-sm font-medium">
                  {appName} — Screenshot {activeIndex + 1} of {screenshots.length}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Close screenshot viewer"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="relative flex w-full items-center justify-center">
                {screenshots.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex - 1 + screenshots.length) % screenshots.length)
                    }
                    aria-label="Previous screenshot"
                    className="absolute left-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                )}

                <img
                  src={screenshots[activeIndex]}
                  alt={`${appName} screenshot ${activeIndex + 1}`}
                  className="max-h-[78vh] w-auto max-w-full rounded-2xl border border-white/15 object-contain shadow-2xl"
                />

                {screenshots.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setActiveIndex((activeIndex + 1) % screenshots.length)}
                    aria-label="Next screenshot"
                    className="absolute right-2 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
