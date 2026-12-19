import { useEffect, useRef, useState } from 'react';

const LABELED_TICKS = Array.from({ length: 21 }, (_, i) => i * 5); // 0, 5, 10, ..., 100
const FINE_TICKS = Array.from({ length: 101 }, (_, i) => i).filter((n) => n % 5 !== 0);
const EDGE_PAD = 14;

function clamp(v: number, min = 0, max = 1): number {
  return v < min ? min : v > max ? max : v;
}

export function ScrollRuler() {
  const [scrollable, setScrollable] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  const asideRef = useRef<HTMLElement | null>(null);
  const viewportBandRef = useRef<HTMLDivElement | null>(null);
  const accentLineRef = useRef<HTMLDivElement | null>(null);
  const badgeRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const cursorLineRef = useRef<HTMLDivElement | null>(null);
  const cursorLabelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let isRunning = false;
    let isDragging = false;
    let current = 0;
    let target = 0;
    let lastRounded = -1;
    let trackHeight = 0;
    let viewFraction = 0.15;

    const getScrollMetrics = () => {
      const doc = document.documentElement;
      const scrollH = doc.scrollHeight;
      const viewH = window.innerHeight;
      const max = scrollH - viewH;
      if (max <= 24) {
        return { valid: false, ratio: 0, viewFrac: 1 };
      }
      return {
        valid: true,
        ratio: clamp(window.scrollY / max),
        viewFrac: clamp(viewH / scrollH, 0.04, 1),
      };
    };

    const ratioToY = (ratio: number) => {
      const usable = Math.max(1, trackHeight - EDGE_PAD * 2);
      return EDGE_PAD + ratio * usable;
    };

    const clientYToRatio = (clientY: number) => {
      const rect = asideRef.current?.getBoundingClientRect();
      if (!rect) return 0;
      const usable = Math.max(1, rect.height - EDGE_PAD * 2);
      return clamp((clientY - rect.top - EDGE_PAD) / usable);
    };

    const applyVisuals = (ratio: number) => {
      const usable = Math.max(1, trackHeight - EDGE_PAD * 2);
      const y = ratioToY(ratio);

      // Shaded viewport slice representing visible portion of the document
      if (viewportBandRef.current) {
        const bandH = Math.max(18, usable * viewFraction);
        const bandMaxTop = Math.max(EDGE_PAD, trackHeight - EDGE_PAD - bandH);
        const bandTop = clamp(y - bandH * 0.5, EDGE_PAD, bandMaxTop);
        viewportBandRef.current.style.transform = `translate3d(0, ${bandTop.toFixed(2)}px, 0) scaleY(${(bandH / 100).toFixed(4)})`;
      }

      // Blue accent horizontal scroll line
      if (accentLineRef.current) {
        accentLineRef.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) translateY(-50%)`;
      }

      // Current percentage readout pinned to accent line
      if (badgeRef.current) {
        badgeRef.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) translateY(-50%)`;
      }

      const rounded = Math.round(ratio * 100);
      if (rounded !== lastRounded) {
        lastRounded = rounded;
        if (labelRef.current) {
          labelRef.current.textContent = `${String(rounded).padStart(3, '0')}%`;
        }
        asideRef.current?.setAttribute('aria-valuenow', String(rounded));
        asideRef.current?.setAttribute('aria-label', `Page scroll progress: ${rounded} percent`);
      }
    };

    const updateCursorPreview = (clientY: number) => {
      const r = clientYToRatio(clientY);
      const y = ratioToY(r);
      if (cursorLineRef.current) {
        cursorLineRef.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) translateY(-50%)`;
      }
      if (cursorLabelRef.current) {
        cursorLabelRef.current.textContent = `${String(Math.round(r * 100)).padStart(3, '0')}%`;
      }
    };

    const scrollToRatio = (ratio: number, instant = true) => {
      const doc = document.documentElement;
      const max = Math.max(0, doc.scrollHeight - window.innerHeight);
      window.scrollTo({
        top: ratio * max,
        behavior: instant || reducedMotion ? 'auto' : 'smooth',
      });
    };

    const step = () => {
      const diff = target - current;
      if (reducedMotion || isDragging || Math.abs(diff) < 0.0004) {
        current = target;
        applyVisuals(current);
        isRunning = false;
        return;
      }
      current += diff * 0.22;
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
      const { valid, ratio, viewFrac } = getScrollMetrics();
      setScrollable(valid);
      viewFraction = viewFrac;
      target = ratio;
      current = ratio;
      applyVisuals(current);
    };

    const onScroll = () => {
      const { valid, ratio, viewFrac } = getScrollMetrics();
      if (!valid) {
        setScrollable(false);
        return;
      }
      setScrollable(true);
      viewFraction = viewFrac;
      target = ratio;
      if (isDragging) {
        current = ratio;
        applyVisuals(current);
      } else {
        kick();
      }
    };

    const el = asideRef.current;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || !el) return;
      isDragging = true;
      setDragging(true);
      el.setPointerCapture(e.pointerId);
      const r = clientYToRatio(e.clientY);
      target = r;
      current = r;
      updateCursorPreview(e.clientY);
      scrollToRatio(r, true);
      applyVisuals(current);
    };

    const onPointerMove = (e: PointerEvent) => {
      updateCursorPreview(e.clientY);
      if (!isDragging) return;
      const r = clientYToRatio(e.clientY);
      target = r;
      current = r;
      scrollToRatio(r, true);
      applyVisuals(current);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      setDragging(false);
      try {
        el?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }
    };

    measureAndSync();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measureAndSync, { passive: true });
    el?.addEventListener('pointerdown', onPointerDown);
    el?.addEventListener('pointermove', onPointerMove);
    el?.addEventListener('pointerup', onPointerUp);
    el?.addEventListener('pointercancel', onPointerUp);

    const ro = new ResizeObserver(() => {
      trackHeight = asideRef.current?.clientHeight ?? window.innerHeight - 56;
      const { valid, ratio, viewFrac } = getScrollMetrics();
      setScrollable(valid);
      viewFraction = viewFrac;
      target = ratio;
      applyVisuals(current);
    });
    ro.observe(document.documentElement);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measureAndSync);
      el?.removeEventListener('pointerdown', onPointerDown);
      el?.removeEventListener('pointermove', onPointerMove);
      el?.removeEventListener('pointerup', onPointerUp);
      el?.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  if (!scrollable) return null;

  const isExpanded = hovered || dragging;

  return (
    <aside
      ref={asideRef}
      role="slider"
      tabIndex={0}
      aria-label="Page scroll progress: 0 percent"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      aria-orientation="vertical"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onKeyDown={(e) => {
        const doc = document.documentElement;
        const max = Math.max(0, doc.scrollHeight - window.innerHeight);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          window.scrollBy({ top: window.innerHeight * 0.25, behavior: 'smooth' });
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          window.scrollBy({ top: -window.innerHeight * 0.25, behavior: 'smooth' });
        } else if (e.key === 'Home') {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (e.key === 'End') {
          e.preventDefault();
          window.scrollTo({ top: max, behavior: 'smooth' });
        }
      }}
      className={`pointer-events-auto fixed bottom-0 right-0 top-14 z-30 hidden select-none border-l border-[var(--line)] bg-[var(--bg)]/80 backdrop-blur-md transition-[width,background-color] duration-200 xl:block ${
        isExpanded ? 'w-16 cursor-ns-resize bg-[var(--bg)]/95' : 'w-12 cursor-crosshair'
      }`}
    >
      {/* Translucent viewport window slice showing currently visible portion */}
      <div
        ref={viewportBandRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[100px] origin-top border-y will-change-transform transition-colors duration-200 ${
          isExpanded
            ? 'border-[var(--line-strong)] bg-[var(--text)]/[0.11]'
            : 'border-[var(--line)] bg-[var(--text)]/[0.06]'
        }`}
        style={{ transform: 'translate3d(0, 14px, 0) scaleY(0.15)' }}
      />

      {/* Fine 1% ticks revealed on hover for precision scrubbing */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-[14px] top-[14px] transition-opacity duration-200 ${
          isExpanded ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {FINE_TICKS.map((tick) => (
          <span
            key={`f-${tick}`}
            className="absolute right-0 h-px w-1.5 bg-[var(--line)]"
            style={{ top: `${tick}%` }}
          />
        ))}
      </div>

      {/* Every-5% labeled ticks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-[14px] top-[14px]"
      >
        {LABELED_TICKS.map((tick) => {
          const isMajor = tick % 25 === 0;
          const showLabel = isExpanded || isMajor;
          return (
            <div
              key={`t-${tick}`}
              className="absolute right-0 flex -translate-y-1/2 items-center gap-1"
              style={{ top: `${tick}%` }}
            >
              <span
                className={`font-mono text-[9px] tabular-nums transition-opacity duration-200 ${
                  isMajor ? 'font-semibold text-[var(--text-secondary)]' : 'text-[var(--text-muted)]'
                } ${showLabel ? 'opacity-100' : 'opacity-0'}`}
              >
                {tick}
              </span>
              <span
                className={`h-px transition-[width,background-color] duration-200 ${
                  isMajor
                    ? 'w-3.5 bg-[var(--line-strong)]'
                    : isExpanded
                      ? 'w-2.5 bg-[var(--text-muted)]'
                      : 'w-2 bg-[var(--line)]'
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Live accent scroll position line */}
      <div
        ref={accentLineRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-[var(--accent)] shadow-[0_0_8px_var(--accent)] will-change-transform"
        style={{ transform: 'translate3d(0, 14px, 0) translateY(-50%)' }}
      />

      {/* Current percentage readout pinned to accent line */}
      <div
        ref={badgeRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1 top-0 will-change-transform"
        style={{ transform: 'translate3d(0, 14px, 0) translateY(-50%)' }}
      >
        <span
          ref={labelRef}
          className="font-mono text-[9px] font-bold tabular-nums leading-none text-[var(--accent-ink)]"
        >
          000%
        </span>
      </div>

      {/* Interactive hover crosshair line tracking cursor Y */}
      <div
        ref={cursorLineRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-center will-change-transform transition-opacity duration-150 ${
          isExpanded ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ transform: 'translate3d(0, 14px, 0) translateY(-50%)' }}
      >
        <span className="h-[2px] w-full bg-[var(--text-strong)]" />
        <span
          ref={cursorLabelRef}
          className="absolute right-full mr-1.5 bg-[var(--invert-bg)] px-1.5 py-0.5 font-mono text-[9px] font-bold tabular-nums leading-none text-[var(--invert-fg)]"
        >
          000%
        </span>
      </div>
    </aside>
  );
}
