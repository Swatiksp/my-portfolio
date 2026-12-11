import { useTheme } from "../lib/theme";
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";

/* Case study section bar: pinned under the site nav. Each section is a segment with a thin rail under its label:
   sections you have passed are filled, the one in view fills as you scroll through it, and the ones ahead are empty.
   A single Yarndings 12 glyph (the same glyphs as the page edges) rides the leading edge of the fill, turning as you
   scroll and leaning toward the cursor. The active label fills green with the same progress, and letters near the
   cursor swell. Story segments sit first and read louder than Research. */

const FOREST_DARK = "#7ccf98"; // the green, lifted for the dark bar
const FOREST_LIGHT = "#2a6a45"; // the green for the light bar, a touch brighter than the site's deep forest
const BAR_H = 36;
const RAIL = 2; // px
const RAIL_BOTTOM = 6; // px above the bar's bottom edge
const MARKER = 14; // px: the riding glyph
const GLYPHS = "qkrs";

export const PROGRESS_BAR_HEIGHT = BAR_H;

export type ProgressItem = {
  label: string;
  short?: string;
  group?: "story" | "research";
  /** The page sections (data-focus-section) this segment covers, so its rail can follow the scroll through them. */
  focus?: number[];
};

const FULL_LABELS_MIN_WIDTH = 1280;

function useRoomForFullLabels() {
  const query = `(min-width: ${FULL_LABELS_MIN_WIDTH}px)`;
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return wide;
}

/** How far through the active segment's sections the reading line has got, 0 to 1. */
function useSectionProgress(focus: number[] | undefined, offsetTop: number) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!focus || focus.length === 0) {
      setProgress(0);
      return;
    }
    let raf = 0;
    const measure = () => {
      raf = 0;
      const els = focus.map((n) => document.querySelector<HTMLElement>(`[data-focus-section="${n}"]`)).filter((el): el is HTMLElement => !!el);
      if (els.length === 0) return;
      const top = els[0].getBoundingClientRect().top;
      const bottom = els[els.length - 1].getBoundingClientRect().bottom;
      const chrome = offsetTop + BAR_H;
      const line = chrome + (window.innerHeight - chrome) * 0.45;
      const p = bottom - top > 0 ? (line - top) / (bottom - top) : 0;
      const next = Math.round(Math.min(1, Math.max(0, p)) * 200) / 200;
      setProgress((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [focus, offsetTop]);
  return progress;
}

/** A label split into letters that rise into place one after another (the stagger is a CSS variable, so it costs nothing per frame). */
const Letters = memo(function Letters({ text, rise = true }: { text: string; rise?: boolean }) {
  return (
    <>
      {Array.from(text).map((ch, i) => (
        <span key={i} className={rise ? "pbar-letter" : "pbar-letter pbar-still"} style={{ ["--i" as string]: i }}>
          {ch === " " ? " " : ch}
        </span>
      ))}
    </>
  );
});

export function SectionProgressBar({
  items,
  activeIndex,
  onSelect,
  offsetTop = 66,
  dark: darkProp = false,
}: {
  items: ProgressItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
  offsetTop?: number;
  dark?: boolean;
}) {
  const { dark: siteDark } = useTheme();
  const dark = darkProp || siteDark; // the page may turn the bar dark itself (SpecTrim); site dark mode does too
  const fullLabels = useRoomForFullLabels();
  const focusKey = items[activeIndex]?.focus;
  const progress = useSectionProgress(focusKey, offsetTop);
  const navRef = useRef<HTMLElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [segs, setSegs] = useState<{ left: number; width: number }[]>([]);
  const [still, setStill] = useState(false);

  // where each segment sits, so the marker can be placed
  useLayoutEffect(() => {
    const measure = () => {
      const next = items.map((_, i) => {
        const el = btnRefs.current[i];
        return el ? { left: el.offsetLeft, width: el.offsetWidth } : { left: 0, width: 0 };
      });
      setSegs((prev) => (prev.length === next.length && prev.every((p, i) => p.left === next[i].left && p.width === next[i].width) ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    btnRefs.current.forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [items, activeIndex, fullLabels]);

  // the cursor: letters near the pointer swell and lift a little; the marker leans toward it
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStill(reduced);
    const nav = navRef.current;
    if (!nav || reduced) return;
    let raf = 0;
    let x = 0;
    let y = 0;
    let over = false;
    // Letter positions are measured once when the pointer arrives (and again if the labels change), not on every
    // frame, and only letters near the pointer are touched, so moving across the bar costs next to nothing.
    let letters: HTMLElement[] = [];
    let centers: number[] = [];
    let lit: number[] = [];
    let dirty = true;
    let measuredAt = 0;
    const measure = () => {
      letters = Array.from(nav.querySelectorAll<HTMLElement>(".pbar-letter"));
      centers = letters.map((el) => {
        const r = el.getBoundingClientRect();
        return r.left + r.width / 2;
      });
      lit = [];
      dirty = false;
      measuredAt = performance.now();
    };
    const markDirty = () => {
      dirty = true;
    };
    const paint = () => {
      raf = 0;
      if (dirty || performance.now() - measuredAt > 400) measure(); // (re-measured now and then: the labels shift when the active section changes)
      const next: number[] = [];
      if (over) {
        for (let k = 0; k < letters.length; k++) {
          const d = (x - centers[k]) / 34;
          if (d > 3.2 || d < -3.2) continue;
          const w = Math.exp(-d * d);
          if (w < 0.01) continue;
          letters[k].style.setProperty("--w", w.toFixed(3));
          next.push(k);
        }
      }
      for (const k of lit) if (!next.includes(k)) letters[k]?.style.setProperty("--w", "0");
      lit = next;
      const m = markerRef.current;
      if (m) {
        let lx = 0;
        let ly = 0;
        if (over) {
          const r = m.getBoundingClientRect();
          const dx = x - (r.left + r.width / 2);
          const dy = y - (r.top + r.height / 2);
          const d = Math.hypot(dx, dy) || 1;
          const k = Math.tanh(d / 90);
          lx = (dx / d) * k;
          ly = (dy / d) * k;
        }
        m.style.setProperty("--lx", lx.toFixed(3));
        m.style.setProperty("--ly", ly.toFixed(3));
      }
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || document.documentElement.hasAttribute("data-fx-lite")) return;
      if (!over) dirty = true;
      over = true;
      x = e.clientX;
      y = e.clientY;
      queue();
    };
    const leave = () => {
      over = false;
      queue();
    };
    nav.addEventListener("pointermove", move);
    nav.addEventListener("pointerleave", leave);
    window.addEventListener("resize", markDirty);
    return () => {
      window.removeEventListener("resize", markDirty);
      cancelAnimationFrame(raf);
      nav.removeEventListener("pointermove", move);
      nav.removeEventListener("pointerleave", leave);
    };
  }, []);

  const accent = dark ? FOREST_DARK : FOREST_LIGHT;
  const passedColor = dark ? "rgba(124,207,152,0.55)" : "rgba(31,61,43,0.5)";
  const railBase = dark ? "rgba(255,255,255,0.14)" : "rgba(42,32,24,0.12)";
  const firstResearch = items.findIndex((item) => item.group === "research");

  const activeSeg = segs[activeIndex];
  // the marker rides the leading edge of the fill, kept just inside the segment at both ends
  const markerX = activeSeg ? activeSeg.left + Math.min(activeSeg.width - MARKER / 2 - 2, Math.max(MARKER / 2 + 2, activeSeg.width * progress)) : 0;

  return (
    <nav
      ref={navRef}
      aria-label="Case study sections"
      className="fixed left-0 right-0 hidden min-[900px]:block"
      style={{
        top: offsetTop,
        height: BAR_H,
        zIndex: 45,
        background: dark ? "rgba(11,12,14,0.86)" : "rgba(255,255,255,0.86)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        borderBottom: dark ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(42,32,24,0.08)",
        transition: "background 500ms ease, border-color 500ms ease",
      }}
    >
      <div className="relative flex w-full h-full">
        {items.map((item, i) => {
          const active = i === activeIndex;
          const passed = i < activeIndex;
          const research = item.group === "research";
          const splitBefore = firstResearch > 0 && i === firstResearch;
          const ink = dark ? "255,255,255" : "0,0,0";
          const color = active ? accent : passed ? `rgba(${ink},${research ? 0.5 : 0.62})` : `rgba(${ink},${research ? 0.36 : 0.45})`;
          const fillWidth = passed ? 100 : active ? progress * 100 : 0;
          return (
            <button
              key={item.label}
              ref={(el) => {
                btnRefs.current[i] = el;
              }}
              type="button"
              aria-current={active ? "true" : undefined}
              aria-label={`${item.label}${passed ? ", done" : active ? `, ${Math.round(progress * 100)} percent` : ""}`}
              onClick={() => onSelect(i)}
              className="relative border-none bg-transparent cursor-pointer p-0 flex items-center justify-center whitespace-nowrap overflow-hidden"
              style={{
                flex: research ? (active ? "0.85 1 auto" : "0.7 1 auto") : active ? "1.15 0 auto" : "1 1 auto",
                minWidth: 0,
                marginLeft: splitBefore ? 12 : 0,
                padding: fullLabels ? "0 10px 10px" : "0 8px 10px",
                fontFamily: "'Roboto', sans-serif",
                fontSize: "var(--fs-label, 12.5px)",
                lineHeight: "var(--lh-label, 16px)",
                fontWeight: active ? 700 : 500,
                textOverflow: "ellipsis",
                color,
                transition: "color 300ms ease",
              }}
            >
              {active ? (
                /* the active label: its letters rise in as it becomes active, and the green fills them left to right as you scroll the section */
                <span className="relative inline-block max-w-full overflow-hidden text-ellipsis whitespace-nowrap align-middle">
                  <span aria-hidden style={{ color: `rgba(${ink},${research ? 0.4 : 0.5})` }}>
                    <Letters text={item.label} />
                  </span>
                  <span
                    aria-hidden
                    className="absolute inset-0 overflow-hidden text-ellipsis whitespace-nowrap"
                    style={{ color: accent, clipPath: `inset(0 ${(100 - progress * 100).toFixed(1)}% 0 0)`, transition: "clip-path 120ms linear" }}
                  >
                    <Letters text={item.label} />
                  </span>
                </span>
              ) : (
                <span className="overflow-hidden text-ellipsis">
                  <Letters text={fullLabels ? item.label : item.short ?? item.label} rise={false} />
                </span>
              )}
              {/* the rail: empty ahead, full behind, filling while this section is in view */}
              <span aria-hidden className="absolute left-0 right-0 pointer-events-none" style={{ bottom: RAIL_BOTTOM, height: RAIL, background: railBase }}>
                <span
                  className="absolute left-0 top-0 bottom-0"
                  style={{
                    width: `${fillWidth}%`,
                    background: active ? accent : passedColor,
                    transition: active ? "width 120ms linear, background 300ms ease" : "width 400ms ease, background 300ms ease",
                  }}
                />
              </span>
            </button>
          );
        })}
        {/* the glyph that rides the leading edge of the fill */}
        {activeSeg && (
          <span
            ref={markerRef}
            aria-hidden
            className="pbar-marker absolute pointer-events-none"
            style={{
              left: markerX,
              bottom: 0,
              color: accent,
              rotate: still ? "0deg" : `${(progress * 540).toFixed(1)}deg`,
              transition: "left 120ms linear, color 300ms ease, translate 180ms ease-out",
            }}
          >
            {GLYPHS[activeIndex % GLYPHS.length]}
          </span>
        )}
      </div>
    </nav>
  );
}
