import { useEffect, useRef, useState } from "react";

/* ───────────── Edge glyph columns ─────────────
   Figma "Example 1.1" (node 801:42150): two vertical auto-layouts of Yarndings 12 glyphs, one on each side edge of the
   page, below the nav. Each column is 70px wide with 10px padding around 61.2px glyphs (q, k, r, s repeating), no gap,
   in #f2ddcc, and sticks out 20px past the page edge so the pattern is cut off by the window. They stay put while the
   page scrolls. Hidden on narrow windows where they would run into the content.

   `interactive` swaps the big glyphs for a field of three bands: large glyphs along the page edge, then smaller, then
   smaller again toward the content, each band thinner than the last, with random glyphs. Glyphs always stay upright.
   Wherever the cursor is on the page, every glyph leans toward it, sliding a few pixels in its direction (the big
   ones further than the small ones, so the field has depth); the ones within reach also swell a touch and warm to a
   deeper tone. They ease back to rest when the cursor leaves the window. Off for reduced motion and on devices with
   no hover. */

const GLYPHS = ["q", "k", "r", "s"];
const COLOR = "var(--glyph)"; // theme token: cream in light, a faint warm dark in dark mode
const HOT = "var(--glyph-hot)"; // the deeper tone a glyph warms toward near the cursor
const SIZE = 61.2;
const NAV_H = 66;
const COLUMN_W = 70;
const PAD = 10;
const OVERHANG = 20;
const MIN_WIDTH = 900;

// Interactive columns: bands of glyphs from the page edge inward. Each band is a column of square cells of its own
// size; the size and the share of cells filled both fall away from the edge, so the pattern thins out and shrinks.
const BANDS = [
  { size: 40, density: 0.86, alpha: 1 },
  { size: 26, density: 0.56, alpha: 0.9 },
  { size: 16, density: 0.32, alpha: 0.8 },
];
const EDGE_CUT = 12; // px of the outermost band hidden past the window edge
const BANDS_W = BANDS.reduce((n, b) => n + b.size, 0);
// The column clips what sticks out of it. Leave room on its inner side so a glyph that slides toward the cursor or
// swells is never cut off by the column's own edge (only the window edge, on the outer side, cuts glyphs).
const INNER_ROOM = 48;

// A stable pseudo-random number in 0..1 for a pair of integers, so the scatter is the same on every render.
function rnd(a: number, b: number) {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Cursor interaction
const RADIUS = 220; // px: within this the cursor also pulls a glyph harder, grows it and warms its colour
const LEAN = 0.2; // how far a glyph slides toward the cursor, as a share of its own size (a 40px glyph moves 8px)
const NEAR_BOOST = 0.5; // extra lean, as a share of LEAN, for glyphs within reach of the cursor
const MAX_GROW = 0.14; // extra scale for a glyph right under the cursor
const FOLLOW_MIN = 0.05; // 0..1 per frame: how quickly a glyph catches up with the cursor; each glyph gets its own
const FOLLOW_MAX = 0.12; // pace between these two, so the field ripples instead of moving as one

function useViewport() {
  const read = () => ({
    w: typeof window === "undefined" ? 1440 : window.innerWidth,
    h: typeof window === "undefined" ? 900 : window.innerHeight,
  });
  const [size, setSize] = useState(read);
  useEffect(() => {
    const on = () => setSize(read());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return size;
}

function canReact() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function Column({ side, count, hidden }: { side: "left" | "right"; count: number; hidden: boolean }) {
  return (
    <div
      aria-hidden
      className="fixed flex flex-col items-start overflow-hidden pointer-events-none select-none"
      style={{
        [side]: -OVERHANG,
        top: NAV_H + 32,
        bottom: 0,
        width: COLUMN_W,
        padding: PAD,
        justifyContent: "center",
        boxSizing: "border-box",
        zIndex: 1,
        opacity: hidden ? 0 : 1,
        transition: "opacity 500ms ease",
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="block shrink-0"
          style={{
            width: COLUMN_W - 2 * PAD,
            fontFamily: "'Yarndings 12', sans-serif",
            fontSize: SIZE,
            height: SIZE,
            lineHeight: `${SIZE}px`,
            color: COLOR,
          }}
        >
          {GLYPHS[i % GLYPHS.length]}
        </span>
      ))}
    </div>
  );
}

/** The interactive field for one side: bands of glyphs shrinking and thinning away from the page edge. */
function BandColumn({ side, height, hidden }: { side: "left" | "right"; height: number; hidden: boolean }) {
  const seed = side === "left" ? 1 : 2;
  const avail = height - NAV_H - 32 - PAD;
  let x = 0;
  const cells: React.ReactNode[] = [];
  BANDS.forEach((band, b) => {
    const rows = Math.max(1, Math.floor(avail / band.size));
    const top = PAD + (avail - rows * band.size) / 2;
    for (let r = 0; r < rows; r++) {
      const wave = 0.85 + 0.15 * Math.sin(r * (0.5 - b * 0.12) + seed * 2 + b);
      const density = band.density * wave;
      if (rnd(r * 3 + b * 101 + seed, r * 7 + b + 2) > density) continue;
      const jitter = band.size * 0.12;
      cells.push(
        <span
          key={`${b}-${r}`}
          data-glyph=""
          data-side={side}
          data-size={band.size}
          className="block"
          style={{
            position: "absolute",
            [side]: x + (rnd(r, 11 + b + seed) - 0.5) * jitter,
            top: top + r * band.size + (rnd(r, 17 + b + seed) - 0.5) * jitter,
            width: band.size,
            height: band.size,
            fontFamily: "'Yarndings 12', sans-serif",
            fontSize: band.size,
            lineHeight: `${band.size}px`,
            color: COLOR,
            opacity: band.alpha * (0.75 + 0.25 * rnd(r, 23 + b + seed)),
            willChange: "transform",
          }}
        >
          {GLYPHS[Math.floor(rnd(r + 5 + seed, b * 9 + 3) * GLYPHS.length)]}
        </span>,
      );
    }
    x += band.size;
  });
  return (
    <div
      aria-hidden
      className="fixed overflow-hidden pointer-events-none select-none"
      style={{
        [side]: -EDGE_CUT,
        top: NAV_H + 32,
        bottom: 0,
        width: BANDS_W + INNER_ROOM,
        zIndex: 1,
        opacity: hidden ? 0 : 1,
        transition: "opacity 500ms ease",
      }}
    >
      {cells}
    </div>
  );
}

/** Drives every `[data-glyph]` span inside `root` from one animation loop. */
function useGlyphReaction(root: React.RefObject<HTMLDivElement | null>, enabled: boolean, deps: unknown[]) {
  useEffect(() => {
    if (!enabled || !canReact()) return;
    const host = root.current;
    if (!host) return;
    const nodes = Array.from(host.querySelectorAll<HTMLElement>("[data-glyph]"));
    if (!nodes.length) return;

    // Per glyph: its centre on screen (fixed, so measured once per layout), and the current eased state.
    type G = { el: HTMLElement; size: number; follow: number; cx: number; cy: number; side: number; k: number; dx: number; dy: number; grow: number; heat: number };
    let glyphs: G[] = [];
    const measure = () => {
      glyphs = nodes.map((el, i) => {
        const r = el.getBoundingClientRect();
        // Transforms are small and centred, so the box centre stays put; undo any shift in flight.
        const prev = glyphs[i];
        return { el, size: Number(el.dataset.size) || 20, follow: FOLLOW_MIN + (FOLLOW_MAX - FOLLOW_MIN) * rnd(i, 5), cx: r.left + r.width / 2 - (prev?.dx ?? 0), cy: r.top + r.height / 2 - (prev?.dy ?? 0), side: el.dataset.side === "left" ? 1 : -1, k: i, dx: prev?.dx ?? 0, dy: prev?.dy ?? 0, grow: prev?.grow ?? 0, heat: prev?.heat ?? 0 };
      });
    };
    measure();

    let mx = -9999;
    let my = -9999;
    let present = false;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      mx = e.clientX;
      my = e.clientY;
      present = true;
    };
    const onLeave = () => { present = false; };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    window.addEventListener("resize", measure);

    let raf = 0;
    let running = true;
    const frame = () => {
      if (!running) return;
      for (const g of glyphs) {
        let wantDx = 0, wantDy = 0, wantGrow = 0, wantHeat = 0;
        if (present) {
          const ox = mx - g.cx;
          const oy = my - g.cy;
          const d = Math.hypot(ox, oy) || 1;
          const raw = Math.max(0, 1 - d / RADIUS);
          const p = raw * raw * (3 - 2 * raw); // smoothstep: a soft edge, no hard on/off
          // Lean toward the cursor from anywhere on the page: glyphs keep their orientation and only slide.
          const pull = g.size * LEAN * (1 + NEAR_BOOST * p);
          wantDx = (ox / d) * pull;
          wantDy = (oy / d) * pull;
          wantGrow = MAX_GROW * p;
          wantHeat = p;
        }
        g.dx += (wantDx - g.dx) * g.follow;
        g.dy += (wantDy - g.dy) * g.follow;
        g.grow += (wantGrow - g.grow) * g.follow;
        g.heat += (wantHeat - g.heat) * g.follow;
        g.el.style.transform = `translate(${g.dx.toFixed(2)}px, ${g.dy.toFixed(2)}px) scale(${(1 + g.grow).toFixed(3)})`;
        g.el.style.color = g.heat > 0.004 ? `color-mix(in srgb, ${HOT} ${(g.heat * 100).toFixed(1)}%, ${COLOR})` : COLOR;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // Don't burn frames in a background tab.
    const onVis = () => {
      if (document.hidden) { running = false; cancelAnimationFrame(raf); }
      else if (!running) { running = true; raf = requestAnimationFrame(frame); }
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", onVis);
      for (const g of glyphs) { g.el.style.transform = ""; g.el.style.color = ""; }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);
}

/** `hidden` fades both columns out (e.g. while a page dissolves to its dark screen).
 *  `interactive` turns on the scattered, cursor-leaning field (see the note at the top). */
export function EdgeGlyphs({ hidden = false, interactive = false }: { hidden?: boolean; interactive?: boolean }) {
  const { w, h } = useViewport();
  const rootRef = useRef<HTMLDivElement>(null);
  const show = w >= MIN_WIDTH;
  useGlyphReaction(rootRef, interactive && show, [h, show]);
  if (!show) return null;
  if (interactive) {
    return (
      <div ref={rootRef} style={{ display: "contents" }}>
        <BandColumn side="left" height={h} hidden={hidden} />
        <BandColumn side="right" height={h} hidden={hidden} />
      </div>
    );
  }
  // As many glyphs as fit between the nav and the bottom of the window (16 in the 998px-tall Figma column).
  const count = Math.max(1, Math.floor((h - NAV_H - 2 * PAD) / SIZE));
  return (
    <>
      <Column side="left" count={count} hidden={hidden} />
      <Column side="right" count={count} hidden={hidden} />
    </>
  );
}
