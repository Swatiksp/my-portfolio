import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { useStableVh } from "../lib/useStableVh";
import { useIsMobile } from "../lib/useIsMobile";
import { MapViewer } from "./ExpandableImage";

const SANS = "'Roboto', sans-serif";

/** A rectangle in the map's own units (the pixel size of the Figma frame). */
export type Rect = { x: number; y: number; w: number; h: number };

/** A pre-cut piece of the map at twice its size, used so a zoomed view is drawn from real pixels instead of an enlarged overview. */
export type Crop = { src: string; rect: Rect };

/**
 * A highlight: one or more shapes (SVG path data in the map's units) cleared together as one. The clear area follows the
 * combined shape, `pad` map units wider all round with rounded corners, so it can hug a pill, a slanted tag, or a
 * whole region made of several pieces.
 */
export type Ring = { shapes: string[]; pad?: number };

/** One stop of the tour: the camera centres on (cx, cy) with `w` map units across the frame, and the rings mark what to look at. */
export type TourStep = { cx: number; cy: number; w: number; rings: Ring[]; hold?: number; crop?: Crop };

export type MapTourProps = {
  /** The map as a picture at (at least) its natural size. */
  src: string;
  /** The vector version, opened in the zoom and pan viewer. */
  svgSrc: string;
  alt: string;
  /** The map's size in its own units. */
  width: number;
  height: number;
  steps: TourStep[];
  /** Background of the frame; the same colour as the map's own edge so letterboxing is invisible. */
  bg?: string;
  /** The frame is always the map's own shape, so no bars show around it. It is never taller than this share of the window. */
  maxVh?: number;
  /** Width of the frame as a share of its column (centred), so two maps side by side can stand equally tall. */
  widthShare?: number;
  /** The tour waits until this is true (used to play two maps one after the other). */
  ready?: boolean;
  /** Called when the tour reaches its last view. */
  onDone?: () => void;
};

const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
// The moving layer is drawn larger than the frame and scaled down, so zooming in enlarges real pixels, not a small picture.
const SUPERSAMPLE = 2;
const VEIL = "rgba(11,13,15,0.76)";

const pill: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  padding: "6px 12px",
  borderRadius: 999,
  border: "1px solid rgba(0,0,0,0.06)",
  background: "rgba(236,236,236,0.8)",
  backdropFilter: "blur(6px)",
  WebkitBackdropFilter: "blur(6px)",
  color: "rgba(0,0,0,0.72)",
  fontFamily: SANS,
  fontSize: "var(--fs-label, 12px)",
  fontWeight: 500,
  cursor: "pointer",
};

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** Which part of the map fills a frame of this shape. Never shows past the map when the view is smaller than the map. */
function viewFor(step: TourStep | null, W: number, H: number, aspect: number): Rect {
  if (!step) {
    // the whole map as large as it fits, centred (bars of the frame's own colour fill the rest)
    if (aspect >= W / H) {
      const w = H * aspect;
      return { x: (W - w) / 2, y: 0, w, h: H };
    }
    const h = W / aspect;
    return { x: 0, y: (H - h) / 2, w: W, h };
  }
  const w = step.w;
  const h = w / aspect;
  const x = h > H || w > W ? step.cx - w / 2 : clamp(step.cx - w / 2, 0, W - w);
  const y = h > H ? (H - h) / 2 : clamp(step.cy - h / 2, 0, H - h);
  return { x: w > W ? (W - w) / 2 : x, y, w, h };
}

const covers = (outer: Rect, inner: Rect) =>
  outer.x <= inner.x + 1 && outer.y <= inner.y + 1 && outer.x + outer.w >= inner.x + inner.w - 1 && outer.y + outer.h >= inner.y + inner.h - 1;

/** Darkens everything except the highlighted shapes, which stay at full brightness. No outline: the shape of the clear area is the highlight. Drawn in map units over the sharp layer. */
function Rings({ view, rings, veil, show }: { view: Rect; rings: Ring[]; veil: number; show: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
      width="100%"
      height="100%"
      aria-hidden
      style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: show ? 1 : 0, transition: show ? "opacity 520ms ease" : "opacity 160ms ease" }}
    >
      <defs>
        <mask id={`v-${id}`} maskUnits="userSpaceOnUse" x={view.x} y={view.y} width={view.w} height={view.h}>
          <rect x={view.x} y={view.y} width={view.w} height={view.h} fill="#fff" />
          {rings.map((r, i) => (
            <g key={i}>
              {r.shapes.map((d, j) => (
                <path key={j} d={d} fill="#000" stroke="#000" strokeWidth={2 * (r.pad ?? 0)} strokeLinejoin="round" />
              ))}
            </g>
          ))}
        </mask>
      </defs>
      <rect x={view.x} y={view.y} width={view.w} height={view.h} fill={VEIL} mask={`url(#v-${id})`} style={{ opacity: veil }} />
    </svg>
  );
}

/**
 * A map that tours itself. When it comes into view (and `ready`), the camera glides to each stop in `steps`, dims everything
 * but what to look at, then pulls back with all of it highlighted. It plays once; Replay runs it again and the map can be opened larger.
 *
 * Built for smoothness: the camera is one CSS transform on one picture (compositor only, no layout), the picture is
 * decoded ahead of time, and once the camera stops the view is drawn again at the screen's own resolution and faded in.
 */
export function MapTour({ src, svgSrc, alt, width: W, height: H, steps, bg = "#0b0d0f", maxVh, widthShare = 1, ready = true, onDone }: MapTourProps) {
  const reduced = useReducedMotion();
  const verb = useIsMobile() ? "Tap" : "Click";
  const winH = useStableVh();
  const frameRef = useRef<HTMLDivElement>(null);
  const [frameW, setFrameW] = useState(538);
  const [inView, setInView] = useState(false);
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0); // 0 overview, 1..n the stops, n+1 pulled back with everything ringed
  const [settled, setSettled] = useState(false);
  const [open, setOpen] = useState(false);
  const last = steps.length + 1;
  const finished = step === last;

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const measure = () => setFrameW(el.getBoundingClientRect().width - 2); // exact, not rounded, so side-by-side frames match to the pixel
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The frame is the map's own shape, so the whole map fills it and nothing else shows.
  const frameH = (frameW * H) / W;
  const aspect = W / H;
  const maxWidth = maxVh ? (winH * maxVh * W) / H : undefined;

  // watch for the frame coming into view
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    if (reduced) {
      setStep(last);
      setSettled(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: [0, 0.1], rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, last]);

  // Decode every picture before the tour starts, so no step has to wait for one (the first move waits for the map itself).
  const [decoded, setDecoded] = useState(false);
  useEffect(() => {
    let alive = true;
    const load = (u: string) => {
      const img = new Image();
      img.src = u;
      return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
    };
    const urls = [src, ...steps.flatMap((s) => (s.crop ? [s.crop.src] : []))];
    Promise.all(urls.map(load)).then(() => alive && setDecoded(true));
    const t = window.setTimeout(() => alive && setDecoded(true), 4000); // never hold the tour back for long
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [src, steps]);

  useEffect(() => {
    if (inView && ready && decoded && !reduced) setStarted(true);
  }, [inView, ready, decoded, reduced]);

  const views = [null, ...steps, null] as (TourStep | null)[];
  const view = viewFor(views[step], W, H, aspect);
  const prevView = viewFor(views[Math.max(0, step - 1)], W, H, aspect);

  // How long the camera takes: a short hop for a zoom, longer for a long pan (measured in screen pixels travelled).
  const ppu = frameW / view.w;
  const travel = Math.hypot(view.x + view.w / 2 - (prevView.x + prevView.w / 2), view.y + view.h / 2 - (prevView.y + prevView.h / 2)) * ppu;
  const move = reduced ? 0 : Math.round(clamp(1000 + (travel - 400) * 0.45, 1000, 2000));

  // the timeline: move, hold, move on
  useEffect(() => {
    if (!started || finished) return;
    const wait = step === 0 ? 500 : move + (steps[step - 1]?.hold ?? 1700);
    const t = window.setTimeout(() => setStep((s) => Math.min(last, s + 1)), wait);
    return () => window.clearTimeout(t);
  }, [started, finished, step, move, steps, last]);

  // the camera has stopped: draw the view sharp and bring the rings in
  useEffect(() => {
    if (reduced) {
      setSettled(true);
      return;
    }
    setSettled(false);
    const t = window.setTimeout(() => setSettled(true), step === 0 ? 0 : move + 60);
    return () => window.clearTimeout(t);
  }, [step, frameW, frameH, reduced, move]);

  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    if (finished) doneRef.current?.();
  }, [finished]);

  const replay = useCallback(() => {
    setStep(0);
    setStarted(true);
  }, []);

  const k = W / view.w;
  const tx = -view.x * ppu;
  const ty = -view.y * ppu;
  const allRings = steps.flatMap((s) => s.rings);
  const ringsNow = step === 0 ? [] : finished ? allRings : steps[step - 1].rings;
  const veilNow = step === 0 ? 0 : finished ? 0.55 : 1;
  const crop = step >= 1 && step <= steps.length ? steps[step - 1].crop : undefined;
  const useCrop = crop && covers(crop.rect, view);

  return (
    <figure className="m-0" style={{ display: "flex", flexDirection: "column", gap: 12, width: widthShare === 1 ? "100%" : `calc((100% - 2px) * ${widthShare} + 2px)`, maxWidth, marginInline: "auto" }}>
      <div
        ref={frameRef}
        role="img"
        aria-label={alt}
        style={{ position: "relative", width: "100%", height: frameH, overflow: "hidden", background: bg, border: "1px solid rgba(0,0,0,0.12)", borderRadius: 10, boxSizing: "border-box", contain: "paint" }}
      >
        {/* the moving layer: one picture, moved by one transform */}
        <img
          src={src}
          alt=""
          decoding="async"
          draggable={false}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: frameW * SUPERSAMPLE,
            height: (frameW * SUPERSAMPLE * H) / W,
            maxWidth: "none",
            transformOrigin: "0 0",
            transform: `translate3d(${tx}px, ${ty}px, 0) scale(${k / SUPERSAMPLE})`,
            transition: reduced || step === 0 ? "none" : `transform ${move}ms ${EASE}`,
            userSelect: "none",
          }}
        />

        {/* the sharp layer: no transform, so it is drawn at the screen's own resolution once the camera stops */}
        <div aria-hidden style={{ position: "absolute", inset: 0, background: bg, opacity: settled ? 1 : 0, transition: settled && !reduced ? "opacity 180ms ease-out" : "none", pointerEvents: "none" }}>
          {useCrop && crop ? (
            <img
              src={crop.src}
              alt=""
              decoding="async"
              draggable={false}
              style={{ position: "absolute", left: (crop.rect.x - view.x) * ppu, top: (crop.rect.y - view.y) * ppu, width: crop.rect.w * ppu, height: crop.rect.h * ppu, maxWidth: "none" }}
            />
          ) : (
            <img
              src={src}
              alt=""
              decoding="async"
              draggable={false}
              style={{ position: "absolute", left: tx, top: ty, width: frameW * k, height: (frameW * k * H) / W, maxWidth: "none" }}
            />
          )}
          <Rings view={view} rings={ringsNow} veil={veilNow} show={settled && step > 0} />
        </div>

        <div style={{ position: "absolute", right: 12, bottom: 12, display: "flex", gap: 8 }}>
          {(started || finished) && !reduced && (
            <button type="button" onClick={replay} style={pill} aria-label="Replay the zoom">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
                <path d="M1.5 6a4.5 4.5 0 1 0 1.4-3.3M1.5 1.2v2.4h2.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Replay
            </button>
          )}
          <button type="button" onClick={() => setOpen(true)} style={pill} aria-label={`Open larger: ${alt}`}>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
              <path d="M7 1h4v4M5 11H1V7M11 1 7.5 4.5M1 11l3.5-3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {verb} to enlarge
          </button>
        </div>
      </div>
      {open && typeof document !== "undefined" && <MapViewer src={svgSrc} preview={src} alt={alt} width={W} height={H} onClose={() => setOpen(false)} />}
    </figure>
  );
}
