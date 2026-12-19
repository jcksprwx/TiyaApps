import { useEffect, useState } from 'react';

const MAJOR_TICKS = [0, 25, 50, 75, 100];
const MINOR_TICKS = Array.from({ length: 21 }, (_, i) => i * 5);

export function ScrollRuler() {
  const [percent, setPercent] = useState(0);
  const [scrollable, setScrollable] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 24) {
        setScrollable(false);
        setPercent(0);
        return;
      }
      setScrollable(true);
      const raw = (window.scrollY / max) * 100;
      setPercent(Math.max(0, Math.min(100, raw)));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  if (!scrollable) return null;

  const rounded = Math.round(percent);
  const display = `${String(rounded).padStart(3, '0')}%`;

  return (
    <aside
      aria-label={`Page scroll progress: ${rounded} percent`}
      className="pointer-events-none fixed bottom-0 right-0 top-14 z-30 hidden w-12 select-none border-l border-[var(--line)] bg-[var(--bg)]/70 backdrop-blur-sm xl:block"
    >
      {/* Track progress fill */}
      <div
        className="absolute left-0 top-0 w-[2px] bg-[var(--accent)] transition-[height] duration-75"
        style={{ height: `${percent}%` }}
      />

      {/* Minor hairline ticks */}
      {MINOR_TICKS.map((tick) => (
        <span
          key={`m-${tick}`}
          className="absolute right-0 h-px w-2 bg-[var(--line)]"
          style={{ top: `${tick}%` }}
          aria-hidden="true"
        />
      ))}

      {/* Major ticks with percentage labels */}
      {MAJOR_TICKS.map((tick) => (
        <div
          key={`M-${tick}`}
          className="absolute right-0 flex -translate-y-1/2 items-center gap-1"
          style={{ top: tick === 0 ? '12px' : tick === 100 ? 'calc(100% - 12px)' : `${tick}%` }}
          aria-hidden="true"
        >
          <span className="font-mono text-[9px] tabular-nums text-[var(--text-muted)]">
            {tick}
          </span>
          <span className="h-px w-3 bg-[var(--line-strong)]" />
        </div>
      ))}

      {/* Live sliding percentage indicator */}
      <div
        className="absolute left-0 flex -translate-y-1/2 items-center transition-[top] duration-75"
        style={{ top: `clamp(16px, ${percent}%, calc(100% - 16px))` }}
      >
        <span className="bg-[var(--invert-bg)] px-1 py-0.5 font-mono text-[9px] font-bold tabular-nums leading-none text-[var(--invert-fg)]">
          {display}
        </span>
      </div>
    </aside>
  );
}
