import { useEffect, useRef, useState } from 'react';

const ALL_TICKS = Array.from({ length: 101 }, (_, i) => i);
const DIGITS = Array.from({ length: 10 }, (_, i) => i);
const TOP_INSET = 60;
const BOTTOM_INSET = 12;

function clamp(v: number, min = 0, max = 1): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function ScrollRuler() {
  const [scrollable, setScrollable] = useState(true);

  const asideRef = useRef<HTMLElement | null>(null);
  const tickRefs = useRef<Array<HTMLDivElement | null>>([]);
  const viewportBandRef = useRef<HTMLDivElement | null>(null);
  const accentLineRef = useRef<HTMLDivElement | null>(null);
  const cursorLineRef = useRef<HTMLDivElement | null>(null);
  const digitColRefs = useRef<Array<HTMLSpanElement | null>>([null, null, null]);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = asideRef.current;
    if (!el) return;

    let rafId = 0;
    let isRunning = false;
    let isHovered = false;
    let isDragging = false;

    let vh = window.innerHeight;
    let scrollH = document.documentElement.scrollHeight;
    let maxScroll = Math.max(0, scrollH - vh);
    let trackH = Math.max(1, vh - TOP_INSET - BOTTOM_INSET);

    // Animated state
    let scrollCurrent = window.scrollY;
    let scrollTarget = window.scrollY;
    let zoomCurrent = 0; // 0 = resting 1:1 document scale, 1 = hovered 0..100 overview
    let zoomTarget = 0;
    let bandOpacity = 0;
    let cursorY = TOP_INSET;
    let lastPct = -1;
    let scrubTargetScroll: number | null = null;

    const measure = () => {
      vh = window.innerHeight;
      scrollH = document.documentElement.scrollHeight;
      maxScroll = Math.max(0, scrollH - vh);
      trackH = Math.max(1, vh - TOP_INSET - BOTTOM_INSET);
      setScrollable(maxScroll > 24);
    };

    const setOdometer = (pct: number) => {
      if (pct === lastPct) return;
      lastPct = pct;
      const d0 = Math.floor(pct / 100) % 10;
      const d1 = Math.floor(pct / 10) % 10;
      const d2 = pct % 10;
      const vals = [d0, d1, d2];
      for (let i = 0; i < 3; i++) {
        const col = digitColRefs.current[i];
        if (col) {
          col.style.transform = `translate3d(0, -${vals[i]}em, 0)`;
        }
      }
      el.setAttribute('aria-valuenow', String(pct));
      el.setAttribute('aria-label', `Page position: ${pct} percent`);
    };

    const renderFrame = () => {
      const ratio = maxScroll > 0 ? clamp(scrollCurrent / maxScroll) : 0;

      // 1) Update all 101 ticks: smoothly compress from document-scale slice -> full 0..100 track
      // Resting scale uses document height directly (so only local ~10-15% slice is visible)
      const docSpan = Math.max(scrollH, trackH * 2);
      for (let i = 0; i <= 100; i++) {
        const node = tickRefs.current[i];
        if (!node) continue;
        const t = i / 100;
        // Resting position: 1:1 document scale sliding past viewport
        const yDoc = TOP_INSET + t * docSpan - scrollCurrent;
        // Hovered overview position: compressed full 0..100 inside track
        const yFull = TOP_INSET + t * trackH;
        const y = lerp(yDoc, yFull, zoomCurrent);

        // Hide offscreen ticks to keep paint minimal
        if (y < -20 || y > vh + 20) {
          node.style.visibility = 'hidden';
        } else {
          node.style.visibility = 'visible';
          node.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
        }
      }

      // 2) Viewport window band (shown cleanly on hover/drag)
      const bandEl = viewportBandRef.current;
      if (bandEl) {
        const bandH = scrollH > 0 ? clamp(vh / scrollH, 0.03, 1) * trackH : trackH;
        const bandTop = scrollH > 0 ? TOP_INSET + (scrollCurrent / scrollH) * trackH : TOP_INSET;
        bandEl.style.opacity = bandOpacity.toFixed(3);
        bandEl.style.height = `${bandH.toFixed(2)}px`;
        bandEl.style.transform = `translate3d(0, ${bandTop.toFixed(2)}px, 0)`;
      }

      // 3) Glowing 1px accent line + rolling odometer (fades in once scrolled past 0%)
      const accentEl = accentLineRef.current;
      if (accentEl) {
        const lineY = TOP_INSET + ratio * trackH;
        const lineVisible = scrollCurrent > 2 || zoomCurrent > 0.05 ? 1 : 0;
        accentEl.style.opacity = String(lineVisible);
        accentEl.style.transform = `translate3d(0, ${lineY.toFixed(2)}px, 0)`;
      }

      // 4) Rolling 3-digit odometer percentage
      setOdometer(Math.round(ratio * 100));

      // 5) Hover 3px solid cursor crosshair (instant 1:1 tracking)
      const cLine = cursorLineRef.current;
      if (cLine) {
        cLine.style.opacity = isHovered || isDragging ? '1' : '0';
        cLine.style.transform = `translate3d(0, ${cursorY.toFixed(2)}px, 0) translateY(-50%)`;
      }
    };

    const tick = () => {
      // Smoothly interpolate zoom (accordion compression)
      const zDiff = zoomTarget - zoomCurrent;
      const bTarget = isHovered || isDragging ? 1 : 0;
      const bDiff = bTarget - bandOpacity;

      if (reducedMotion) {
        zoomCurrent = zoomTarget;
        bandOpacity = bTarget;
      } else {
        zoomCurrent += zDiff * 0.22;
        bandOpacity += bDiff * 0.24;
      }

      // Smoothly scrub window scroll when clicking/dragging on the ruler
      if (scrubTargetScroll !== null) {
        const clampedTarget = Math.round(clamp(scrubTargetScroll, 0, maxScroll));
        const curY = window.scrollY;
        const sDiff = clampedTarget - curY;
        if (reducedMotion || Math.abs(sDiff) <= 1.5) {
          window.scrollTo({ top: clampedTarget, behavior: 'auto' });
          scrollCurrent = clampedTarget;
          scrollTarget = clampedTarget;
          if (!isDragging) scrubTargetScroll = null;
        } else {
          const prevY = curY;
          const nextY = curY + sDiff * 0.28;
          window.scrollTo({ top: nextY, behavior: 'auto' });
          const actualY = window.scrollY;
          scrollCurrent = actualY;
          scrollTarget = actualY;
          // Stop scrubbing if browser clamped us at top/bottom boundary
          if (!isDragging && Math.abs(actualY - prevY) < 0.2) {
            scrubTargetScroll = null;
          }
        }
      } else {
        const sDiff = scrollTarget - scrollCurrent;
        if (reducedMotion || Math.abs(sDiff) < 0.5) {
          scrollCurrent = scrollTarget;
        } else {
          scrollCurrent += sDiff * 0.28;
        }
      }

      renderFrame();

      const settled =
        Math.abs(zoomTarget - zoomCurrent) < 0.001 &&
        Math.abs(bTarget - bandOpacity) < 0.002 &&
        Math.abs(scrollTarget - scrollCurrent) < 0.5 &&
        scrubTargetScroll === null;

      if (settled && !isDragging) {
        zoomCurrent = zoomTarget;
        bandOpacity = bTarget;
        scrollCurrent = scrollTarget;
        renderFrame();
        isRunning = false;
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!isRunning) {
        isRunning = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    const clientYToScroll = (clientY: number) => {
      const r = clamp((clientY - TOP_INSET) / trackH);
      return r * maxScroll;
    };

    const cancelScrub = () => {
      scrubTargetScroll = null;
      isDragging = false;
      scrollTarget = window.scrollY;
      startLoop();
    };

    const onScroll = () => {
      measure();
      if (scrubTargetScroll === null) {
        scrollTarget = window.scrollY;
      }
      startLoop();
    };

    const onResize = () => {
      measure();
      scrollTarget = window.scrollY;
      startLoop();
    };

    const onMouseEnter = (e: MouseEvent) => {
      isHovered = true;
      zoomTarget = 1;
      cursorY = clamp(e.clientY, TOP_INSET, vh - BOTTOM_INSET);
      startLoop();
    };

    const onMouseLeave = () => {
      isHovered = false;
      if (!isDragging) {
        zoomTarget = 0;
      }
      startLoop();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      measure();
      isDragging = true;
      isHovered = true;
      zoomTarget = 1;
      cursorY = clamp(e.clientY, TOP_INSET, vh - BOTTOM_INSET);
      scrubTargetScroll = clientYToScroll(e.clientY);
      el.setPointerCapture(e.pointerId);
      startLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      cursorY = clamp(e.clientY, TOP_INSET, vh - BOTTOM_INSET);
      if (isDragging) {
        scrubTargetScroll = clientYToScroll(e.clientY);
      }
      startLoop();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }
      // If already at or right next to target, release scrub immediately
      if (scrubTargetScroll !== null && Math.abs(window.scrollY - scrubTargetScroll) <= 2) {
        scrubTargetScroll = null;
      }
      if (!isHovered) {
        zoomTarget = 0;
      }
      startLoop();
    };

    const ro = new ResizeObserver(() => {
      measure();
      startLoop();
    });
    ro.observe(document.documentElement);

    measure();
    renderFrame();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('wheel', cancelScrub, { passive: true });
    window.addEventListener('touchstart', cancelScrub, { passive: true });
    window.addEventListener('blur', cancelScrub);
    el.addEventListener('mouseenter', onMouseEnter);
    el.addEventListener('mouseleave', onMouseLeave);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('wheel', cancelScrub);
      window.removeEventListener('touchstart', cancelScrub);
      window.removeEventListener('blur', cancelScrub);
      el.removeEventListener('mouseenter', onMouseEnter);
      el.removeEventListener('mouseleave', onMouseLeave);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  if (!scrollable) return null;

  return (
    <aside
      ref={asideRef}
      role="scrollbar"
      tabIndex={0}
      aria-label="Page position"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      aria-orientation="vertical"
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
      className="fixed inset-y-0 right-0 z-40 hidden w-[60px] cursor-crosshair select-none overflow-hidden xl:block"
    >
      {/* Seamless blurred horizontal fade background (matches ArtCraft, no hard border) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backdropFilter: 'blur(9px)',
          WebkitBackdropFilter: 'blur(9px)',
          backgroundColor: 'color-mix(in srgb, var(--bg) 55%, transparent)',
          maskImage:
            'linear-gradient(to left, black 40%, rgba(0,0,0,0.745) 47.5%, rgba(0,0,0,0.53) 55%, rgba(0,0,0,0.357) 62.5%, rgba(0,0,0,0.22) 70%, rgba(0,0,0,0.118) 77.5%, rgba(0,0,0,0.047) 85%, rgba(0,0,0,0.01) 92.5%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to left, black 40%, rgba(0,0,0,0.745) 47.5%, rgba(0,0,0,0.53) 55%, rgba(0,0,0,0.357) 62.5%, rgba(0,0,0,0.22) 70%, rgba(0,0,0,0.118) 77.5%, rgba(0,0,0,0.047) 85%, rgba(0,0,0,0.01) 92.5%, transparent 100%)',
        }}
      />

      {/* All 101 ticks (0..100): document scale at rest, smoothly compress into full track on hover */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {ALL_TICKS.map((n) => {
          const isMajor = n % 5 === 0;
          return (
            <div
              key={n}
              ref={(el) => {
                tickRefs.current[n] = el;
              }}
              className="absolute left-0 right-0 top-0 flex items-center justify-end will-change-transform"
              style={{ height: 0 }}
            >
              {isMajor && (
                <span className="absolute right-[24px] font-mono text-[9px] leading-none tracking-[0.08em] text-[var(--text)] opacity-50">
                  {n}
                </span>
              )}
              <span
                className={
                  isMajor
                    ? 'block h-px w-[20px] bg-[var(--text)] opacity-80'
                    : 'block h-px w-[10px] bg-[var(--text)] opacity-40'
                }
              />
            </div>
          );
        })}
      </div>

      {/* Viewport window band: visible smoothly on hover/drag */}
      <div
        ref={viewportBandRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 border-y border-[var(--text)]/50 bg-[var(--text)]/10 will-change-transform"
        style={{ opacity: 0, height: '80px', transform: 'translate3d(0, 60px, 0)' }}
      />

      {/* Glowing 1px accent line + 3-digit rolling odometer percentage */}
      <div
        ref={accentLineRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 will-change-transform"
        style={{ opacity: 0, transform: 'translate3d(0, 60px, 0)' }}
      >
        <span
          className="block h-px w-full bg-[var(--accent)]"
          style={{ boxShadow: '0 0 6px var(--accent)' }}
        />
        <span className="absolute right-[2px] top-[4px] inline-flex items-center gap-[1px] font-mono text-[9px] font-medium leading-none tracking-[0.08em] text-[var(--accent-ink)]">
          <span className="ruler-digits">
            {[0, 1, 2].map((colIdx) => (
              <span
                key={colIdx}
                ref={(el) => {
                  digitColRefs.current[colIdx] = el;
                }}
                className="ruler-digit-col"
              >
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            ))}
          </span>
          <span>%</span>
        </span>
      </div>

      {/* Instant 1:1 hover crosshair (3px solid bar tracking cursor Y, no attached badge) */}
      <div
        ref={cursorLineRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[var(--text-strong)] will-change-transform"
        style={{ opacity: 0, transform: 'translate3d(0, 60px, 0) translateY(-50%)' }}
      />
    </aside>
  );
}
