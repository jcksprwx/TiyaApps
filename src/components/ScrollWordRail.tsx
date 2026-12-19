import { useEffect, useRef, useState } from 'react';

export interface ScrollSectionItem {
  id: string;
  label: string;
}

interface ScrollWordRailProps {
  sections: ScrollSectionItem[];
}

interface CharTransform {
  x: number;
  y: number;
  rot: number;
  scale: number;
  mix: number; // 0 = muted (35%), 1 = solid strong (100%)
}

const FONT_SIZE = 34;
const STACK_SCALE = 0.4706; // ~16px
const RAIL_SCALE = 0.5882; // ~20px
const ROW_STEP = 20;
const TOP_START_Y = 78;
const ACTIVE_GAP = 14;
const RULER_CLEARANCE = 64; // clears fixed 48px ScrollRuler + padding
const RAIL_OFFSET_FROM_RULER = 74;

function clamp(v: number, min = 0, max = 1): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
}

/**
 * Computes quadratic Bezier point at t in [0, 1].
 */
function quadBezier(
  p0x: number,
  p0y: number,
  cx: number,
  cy: number,
  p1x: number,
  p1y: number,
  t: number
): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * p0x + 2 * u * t * cx + t * t * p1x,
    y: u * u * p0y + 2 * u * t * cy + t * t * p1y,
  };
}

/**
 * Computes per-character width offsets so proportional uppercase glyphs align crisply.
 */
function measureChars(label: string): { offsets: number[]; totalWidth: number } {
  if (typeof document === 'undefined') {
    const step = FONT_SIZE * 0.68;
    return {
      offsets: label.split('').map((_, i) => i * step + step * 0.5),
      totalWidth: label.length * step,
    };
  }
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const step = FONT_SIZE * 0.68;
    return {
      offsets: label.split('').map((_, i) => i * step + step * 0.5),
      totalWidth: label.length * step,
    };
  }
  ctx.font = `700 ${FONT_SIZE}px "Archivo", "Inter", system-ui, sans-serif`;
  const tracking = 0.6;
  const offsets: number[] = [];
  let cursor = 0;
  for (let i = 0; i < label.length; i++) {
    const ch = label[i]!;
    const w = ch === ' ' ? FONT_SIZE * 0.34 : ctx.measureText(ch).width;
    offsets.push(cursor + w * 0.5);
    cursor += w + tracking;
  }
  return { offsets, totalWidth: Math.max(0, cursor - tracking) };
}

/**
 * Samples a single character's transform along the section's scroll path:
 *  - Bottom-right upcoming stack (horizontal, muted, small)
 *  - Curved peel onto vertical right-edge rail (-90deg, muted, medium)
 *  - Curved peel off vertical rail into active horizontal slot (0deg, solid strong, 34px)
 *  - Top-right passed stack (horizontal, muted, small)
 */
function sampleChar(
  progress: number, // -1.5 (far upcoming) .. 0 (active) .. 1 (passed)
  charIndex: number,
  charCount: number,
  charOffsetFromLeft: number,
  totalWidth: number,
  vw: number,
  vh: number,
  sectionIndex: number,
  totalSections: number
): CharTransform {
  const rightEdge = vw - RULER_CLEARANCE;
  const railX = vw - RAIL_OFFSET_FROM_RULER;

  // Horizontal resting slots (right-aligned)
  const passedY = TOP_START_Y + sectionIndex * ROW_STEP;
  const passedX = rightEdge - (totalWidth - charOffsetFromLeft) * STACK_SCALE;

  const activeY = TOP_START_Y + sectionIndex * ROW_STEP + ACTIVE_GAP + 10;
  const activeX = rightEdge - (totalWidth - charOffsetFromLeft);

  const upcomingFromBottom = totalSections - 1 - sectionIndex;
  const upcomingY = vh - 40 - upcomingFromBottom * ROW_STEP;
  const upcomingX = rightEdge - (totalWidth - charOffsetFromLeft) * STACK_SCALE;

  // Vertical rail coordinates (letters read bottom-to-top when rotated -90deg)
  const railCharYBase = activeY + 130 + (totalWidth - charOffsetFromLeft) * RAIL_SCALE;

  // Slight per-character stagger so words peel & assemble letter-by-letter
  const normChar = charCount > 1 ? charIndex / (charCount - 1) : 0;
  const peelStagger = normChar * 0.24;

  // 1) Passed state: settled compactly in top-right stack
  if (progress >= 0.45) {
    const t = smoothstep((progress - 0.45) / 0.4);
    return {
      x: lerp(activeX, passedX, t),
      y: lerp(activeY, passedY, t),
      rot: 0,
      scale: lerp(1, STACK_SCALE, t),
      mix: lerp(1, 0, t),
    };
  }

  // 2) Active resting window: crisp full-size horizontal label at top-right
  if (progress >= -0.06 && progress < 0.45) {
    return {
      x: activeX,
      y: activeY,
      rot: 0,
      scale: 1,
      mix: 1,
    };
  }

  // 3) Assembling arc: vertical rail -> curved peel into active horizontal slot
  // Characters enter the curve staggered from index 0 (leftmost) to last
  const assembleStart = -0.66 - (1 - normChar) * 0.2;
  const assembleEnd = -0.06 - (1 - normChar) * 0.14;
  if (progress >= assembleStart && progress < -0.06) {
    const localT = smoothstep((progress - assembleStart) / (assembleEnd - assembleStart));
    const startX = railX;
    const startY = activeY + 150 + (totalWidth - charOffsetFromLeft) * RAIL_SCALE * 0.85;
    // Outward bezier control point gives the signature sweeping letter arc
    const arcRadius = 72 + (1 - normChar) * 38;
    const pt = quadBezier(startX, startY, startX - arcRadius, activeY + 34, activeX, activeY, localT);
    return {
      x: pt.x,
      y: pt.y,
      rot: lerp(-90, 0, localT),
      scale: lerp(RAIL_SCALE, 1, localT),
      mix: smoothstep(clamp((localT - 0.35) / 0.65)),
    };
  }

  // 4) Traveling vertically along the right rail
  const railEnterEnd = -0.88 - peelStagger;
  if (progress >= railEnterEnd && progress < assembleStart) {
    const travelT = clamp((progress - railEnterEnd) / (assembleStart - railEnterEnd));
    const yBottom = Math.min(upcomingY - 120, activeY + 300) + (totalWidth - charOffsetFromLeft) * RAIL_SCALE * 0.85;
    const yTop = activeY + 150 + (totalWidth - charOffsetFromLeft) * RAIL_SCALE * 0.85;
    return {
      x: railX,
      y: lerp(yBottom, yTop, travelT),
      rot: -90,
      scale: RAIL_SCALE,
      mix: 0,
    };
  }

  // 5) Leaving bottom-right stack onto the vertical rail (letter-by-letter peel)
  const peelStart = -1.32 - peelStagger * 0.5;
  if (progress >= peelStart && progress < railEnterEnd) {
    const localT = smoothstep((progress - peelStart) / (railEnterEnd - peelStart));
    const endY = Math.min(upcomingY - 120, activeY + 300) + (totalWidth - charOffsetFromLeft) * RAIL_SCALE * 0.85;
    const pt = quadBezier(
      upcomingX,
      upcomingY,
      railX - 42,
      upcomingY - 40,
      railX,
      Math.max(railCharYBase, endY),
      localT
    );
    return {
      x: pt.x,
      y: pt.y,
      rot: lerp(0, -90, localT),
      scale: lerp(STACK_SCALE, RAIL_SCALE, localT),
      mix: 0,
    };
  }

  // 6) Resting in bottom-right upcoming stack
  return {
    x: upcomingX,
    y: upcomingY,
    rot: 0,
    scale: STACK_SCALE,
    mix: 0,
  };
}

export function ScrollWordRail({ sections }: ScrollWordRailProps) {
  const [mounted, setMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [viewport, setViewport] = useState({ w: 1440, h: 900 });
  const [progresses, setProgresses] = useState<number[]>(() =>
    sections.map((_, i) => (i === 0 ? 0 : -1.8))
  );
  const metricsRef = useRef<Array<{ offsets: number[]; totalWidth: number }>>([]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onMq = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onMq);

    metricsRef.current = sections.map((s) => measureChars(s.label.toUpperCase()));
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    setMounted(true);

    let rafId = 0;

    const compute = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setViewport((prev) => (prev.w === vw && prev.h === vh ? prev : { w: vw, h: vh }));

      const anchorY = vh * 0.34;
      const span = Math.max(vh * 0.9, 520);
      const next: number[] = [];
      let closestIdx = 0;
      let closestDist = Infinity;

      for (let i = 0; i < sections.length; i++) {
        const el = document.getElementById(sections[i]!.id);
        if (!el) {
          next.push(i === 0 ? 0 : -2);
          continue;
        }
        const rect = el.getBoundingClientRect();
        // When section top is at anchorY -> progress ~ 0 (active)
        // When section top is far below -> progress < 0 (upcoming)
        // When section bottom passes above anchorY -> progress > 0.45 (passed)
        const relTop = anchorY - rect.top;
        const sectionH = Math.max(rect.height, 260);
        let p: number;
        if (relTop < 0) {
          p = relTop / span; // negative
        } else if (relTop <= sectionH) {
          // Inside section: ease gently across active window [-0.06 .. 0.42]
          p = (relTop / sectionH) * 0.42;
        } else {
          // Past section
          p = 0.45 + Math.min(1, (relTop - sectionH) / (span * 0.45)) * 0.55;
        }

        // First section starts active at scrollY == 0
        if (i === 0 && window.scrollY < 40) p = 0;

        next.push(p);
        const dist = Math.abs(rect.top + rect.height * 0.25 - anchorY);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      }

      setProgresses(next);
      setActiveIndex(closestIdx);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(compute);
    };

    // Wait one frame for fonts/layout then compute
    rafId = requestAnimationFrame(compute);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      mq.removeEventListener('change', onMq);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [sections]);

  if (!mounted) return null;

  // Accessible static fallback when user prefers reduced motion
  if (reducedMotion) {
    return (
      <nav
        aria-label="Section index"
        className="fixed right-16 top-20 z-30 hidden flex-col items-end gap-1 xl:flex"
      >
        {sections.map((section, idx) => {
          const isActive = idx === activeIndex;
          return (
            <a
              key={section.id}
              href={`#${section.id}`}
              className={`font-[var(--font-display)] text-xs font-bold uppercase tracking-[0.06em] transition-colors ${
                isActive ? 'text-[var(--text-strong)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {section.label}
            </a>
          );
        })}
      </nav>
    );
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 hidden overflow-hidden select-none xl:block"
      aria-label="Section scroll rail"
    >
      {/* Subtle top-right & bottom-right soft blur masks so words stay crisp */}
      <div
        className="absolute right-12 top-14 h-[260px] w-[360px]"
        style={{
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          maskImage: 'radial-gradient(ellipse at 92% 18%, black 22%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 92% 18%, black 22%, transparent 72%)',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute bottom-0 right-12 h-[190px] w-[320px]"
        style={{
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          maskImage: 'radial-gradient(ellipse at 92% 85%, black 20%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 92% 85%, black 20%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      {sections.map((section, sectionIdx) => {
        const upper = section.label.toUpperCase();
        const chars = upper.split('');
        const metrics = metricsRef.current[sectionIdx];
        if (!metrics) return null;
        const p = progresses[sectionIdx] ?? -1.8;

        // Place invisible clickable hit target at resting stack position
        const isPassed = p >= 0.45;
        const isActive = p >= -0.06 && p < 0.45;
        const upcomingFromBottom = sections.length - 1 - sectionIdx;
        const hitTop = isPassed
          ? TOP_START_Y + sectionIdx * ROW_STEP
          : isActive
            ? TOP_START_Y + sectionIdx * ROW_STEP + ACTIVE_GAP + 10
            : viewport.h - 40 - upcomingFromBottom * ROW_STEP;
        const hitScale = isActive ? 1 : STACK_SCALE;
        const hitWidth = Math.max(48, metrics.totalWidth * hitScale + 12);
        const hitHeight = isActive ? 38 : 22;

        return (
          <div key={section.id}>
            <a
              href={`#${section.id}`}
              aria-label={`Jump to ${section.label}`}
              className="pointer-events-auto absolute right-[60px] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              style={{
                top: hitTop - hitHeight * 0.5,
                width: hitWidth,
                height: hitHeight,
              }}
            />

            {chars.map((ch, charIdx) => {
              const offset = metrics.offsets[charIdx] ?? 0;
              const tf = sampleChar(
                p,
                charIdx,
                chars.length,
                offset,
                metrics.totalWidth,
                viewport.w,
                viewport.h,
                sectionIdx,
                sections.length
              );
              const strongPct = (35 + tf.mix * 65).toFixed(1);

              return (
                <span
                  key={`${section.id}-${charIdx}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 whitespace-pre font-[var(--font-display)] font-bold uppercase leading-none will-change-transform"
                  style={{
                    fontSize: `${FONT_SIZE}px`,
                    color: `color-mix(in srgb, var(--text-strong) ${strongPct}%, var(--bg))`,
                    textShadow: '0 0 6px var(--bg), 0 0 14px var(--bg)',
                    transform: `translate3d(${tf.x.toFixed(1)}px, ${tf.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${tf.rot.toFixed(1)}deg) scale(${tf.scale.toFixed(4)})`,
                  }}
                >
                  {ch}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
