import { useEffect, useRef, useState } from 'react';

const MAJOR_TICKS = [0, 25, 50, 75, 100];
const MINOR_TICKS = Array.from({ length: 21 }, (_, i) => i * 5);

export function ScrollRuler() {
  const [scrollable, setScrollable] = useState(true);
  const asideRef = useRef<HTMLElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const badgeRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let isRunning = false;
    let current = 0;
    let target = 0;
    let lastRounded = -1;
    let trackHeight = 0;

    const getScrollRatio = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 24) {
        return { valid: false, ratio: 0 };
      }
      return {
        valid: true,
        ratio: Math.max(0, Math.min(1, window.scrollY / max)),
      };
    };

    const applyVisuals = (ratio: number) => {
      const bar = barRef.current;
      const badge = badgeRef.current;
      const label = labelRef.current;
      if (bar) {
        bar.style.transform = `scaleY(${ratio.toFixed(5)})`;
      }
      if (badge) {
        const usableH = Math.max(0, trackHeight);
        const rawY = ratio * usableH;
        const clampedY = Math.max(14, Math.min(usableH - 14, rawY));
        badge.style.transform = `translate3d(0, ${clampedY.toFixed(2)}px, 0) translateY(-50%)`;
      }
      const rounded = Math.round(ratio * 100);
      if (rounded !== lastRounded) {
        lastRounded = rounded;
        if (label) {
          label.textContent = `${String(rounded).padStart(3, '0')}%`;
        }
        asideRef.current?.setAttribute('aria-label', `Page scroll progress: ${rounded} percent`);
      }
    };

    const step = () => {
      const diff = target - current;
      if (reducedMotion || Math.abs(diff) < 0.0004) {
        current = target;
        applyVisuals(current);
        isRunning = false;
        return;
      }
      // Smooth exponential damping for silky wheel/trackpad scrolling
      current += diff * 0.2;
      applyVisuals(current);
      rafId = requestAnimationFrame(step);
    };

    const kick = () => {
      if (!isRunning) {
        isRunning = true;
        rafId = requestAnimationFrame(step);
      }
    };

    const measureAndSync = () => {
      trackHeight = asideRef.current?.clientHeight ?? window.innerHeight - 56;
      const { valid, ratio } = getScrollRatio();
      setScrollable(valid);
      target = ratio;
      current = ratio;
      applyVisuals(current);
    };

    const onScroll = () => {
      const { valid, ratio } = getScrollRatio();
      if (!valid) {
        setScrollable(false);
        return;
      }
      setScrollable(true);
      target = ratio;
      kick();
    };

    measureAndSync();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measureAndSync, { passive: true });

    // Re-measure if images/fonts expand page height
    const ro = new ResizeObserver(() => {
      trackHeight = asideRef.current?.clientHeight ?? window.innerHeight - 56;
      const { valid, ratio } = getScrollRatio();
      setScrollable(valid);
      target = ratio;
      applyVisuals(current);
    });
    ro.observe(document.documentElement);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measureAndSync);
    };
  }, []);

  if (!scrollable) return null;

  return (
    <aside
      ref={asideRef}
      aria-label="Page scroll progress: 0 percent"
      className="pointer-events-none fixed bottom-0 right-0 top-14 z-30 hidden w-12 select-none border-l border-[var(--line)] bg-[var(--bg)]/70 backdrop-blur-sm xl:block"
    >
      {/* GPU-composited progress fill bar */}
      <div
        ref={barRef}
        className="absolute inset-y-0 left-0 w-[2px] origin-top bg-[var(--accent)] will-change-transform"
        style={{ transform: 'scaleY(0)' }}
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

      {/* GPU-composited sliding percentage indicator */}
      <div
        ref={badgeRef}
        className="absolute left-0 top-0 flex items-center will-change-transform"
        style={{ transform: 'translate3d(0, 14px, 0) translateY(-50%)' }}
      >
        <span
          ref={labelRef}
          className="bg-[var(--invert-bg)] px-1 py-0.5 font-mono text-[9px] font-bold tabular-nums leading-none text-[var(--invert-fg)]"
        >
          000%
        </span>
      </div>
    </aside>
  );
}
