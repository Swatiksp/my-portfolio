import { useEffect, useRef } from "react";
import type { RefObject } from "react";

/* A magnifying glass for a big picture. Hover the picture and a round lens follows the pointer, showing that spot at
   3x. Through the lens the map is redrawn from its vector (SVG) version, so the text stays razor sharp instead of
   turning into a blown-up bitmap; the page itself keeps using the light bitmap. What you see through the glass also
   has a faint printed-paper grain on it, as if you were looking at a printout up close.

   Built so it cannot slow the page down:
   - nothing runs until the pointer is over the picture: no listeners on scroll, no timers, no loops
   - while it is over, one requestAnimationFrame per pointer move: two position reads and a few transform writes
   - it only moves with transform (the GPU does the rest)
   - the vector map is a big file, so it is fetched only when the map is about to be on screen, decoded when the
     browser is idle, and until it is ready the lens shows the bitmap at 3x, so it never waits or stutters
   - the paper grain is one small tile drawn once on a canvas the first time you hover, then reused; it sits in a
     230px circle, so blending it costs next to nothing
   - phones and tablets (no hover) never get it; "lite" mode (see lib/fxGuard.ts) keeps the magnifier but drops the grain */

let grainTile = "";

/** One seamless tile of paper: fine grain, a few fibres and faint blotches, drawn once. Returns a data URL. */
function paperGrain() {
  if (grainTile) return grainTile;
  const S = 192;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const g = c.getContext("2d");
  if (!g) return "";
  // fine grain
  const d = g.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const n = Math.random();
    d.data[i * 4] = 88;
    d.data[i * 4 + 1] = 88;
    d.data[i * 4 + 2] = 90;
    d.data[i * 4 + 3] = Math.floor(n * n * 24);
  }
  g.putImageData(d, 0, 0);
  // soft blotches and short fibres, drawn at the 9 wrapped positions so the tile has no seam
  const blots = Array.from({ length: 12 }, () => ({ x: Math.random() * S, y: Math.random() * S, r: 24 + Math.random() * 40 }));
  const fibres = Array.from({ length: 64 }, () => {
    const a = Math.random() * Math.PI;
    const len = 8 + Math.random() * 20;
    return { x: Math.random() * S, y: Math.random() * S, dx: Math.cos(a) * len, dy: Math.sin(a) * len, bend: (Math.random() - 0.5) * 8 };
  });
  for (const ox of [-S, 0, S]) {
    for (const oy of [-S, 0, S]) {
      for (const b of blots) {
        const grad = g.createRadialGradient(b.x + ox, b.y + oy, 0, b.x + ox, b.y + oy, b.r);
        grad.addColorStop(0, "rgba(120,120,122,0.035)");
        grad.addColorStop(1, "rgba(120,120,122,0)");
        g.fillStyle = grad;
        g.fillRect(b.x + ox - b.r, b.y + oy - b.r, b.r * 2, b.r * 2);
      }
      g.lineWidth = 0.7;
      g.strokeStyle = "rgba(100,100,104,0.085)";
      for (const f of fibres) {
        g.beginPath();
        g.moveTo(f.x + ox, f.y + oy);
        g.quadraticCurveTo(f.x + ox + f.dx / 2 + f.bend, f.y + oy + f.dy / 2 - f.bend, f.x + ox + f.dx, f.y + oy + f.dy);
        g.stroke();
      }
    }
  }
  grainTile = c.toDataURL("image/png");
  return grainTile;
}

export function MapMagnifier({
  src,
  detailSrc,
  mapRef,
  stageRef,
  boundsRef,
  size = 300,
  zoom = 3,
}: {
  /** The same image file the page shows (already loaded, so nothing new is fetched): what the lens shows until the vector is ready. */
  src: string;
  /** The vector (SVG) version of the same picture: what the lens shows once it has loaded. */
  detailSrc?: string;
  /** The picture to magnify. The lens listens on it, so it must be able to receive the pointer. */
  mapRef: RefObject<HTMLImageElement | null>;
  /** The positioned box the lens is drawn in (it moves in this box's coordinates). */
  stageRef: RefObject<HTMLElement | null>;
  /** Optional: what the lens may not show below (the card edge that cuts the picture off). */
  boundsRef?: RefObject<HTMLElement | null>;
  size?: number;
  zoom?: number;
}) {
  const lensRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const vecRef = useRef<HTMLImageElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const map = mapRef.current;
    const stage = stageRef.current;
    const lens = lensRef.current;
    const content = contentRef.current;
    const img = imgRef.current;
    const vec = vecRef.current;
    const paper = paperRef.current;
    if (!map || !stage || !lens || !content || !img || !vec || !paper) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const R = size / 2;
    let raf = 0;
    let x = 0;
    let y = 0;
    let over = false;
    let shown = false;
    let lastW = 0;
    let grainSet = false;

    const show = (on: boolean) => {
      if (on === shown) return;
      shown = on;
      lens.dataset.on = on ? "1" : "0";
      map.style.cursor = on ? "none" : "";
    };

    const paint = () => {
      raf = 0;
      if (!over) return;
      const m = map.getBoundingClientRect();
      // the picture can slide out from under a still pointer (scrolling): then the glass goes away
      if (x < m.left || x > m.right || y < m.top || y > m.bottom) {
        show(false);
        return;
      }
      show(true);
      const s = stage.getBoundingClientRect();
      if (m.width !== lastW) {
        lastW = m.width;
        for (const el of [img, vec]) {
          el.style.width = `${m.width * zoom}px`;
          el.style.borderRadius = `${26 * zoom}px`;
        }
      }
      const ix = R - (x - m.left) * zoom;
      const iy = R - (y - m.top) * zoom;
      lens.style.transform = `translate3d(${(x - s.left - R).toFixed(1)}px, ${(y - s.top - R).toFixed(1)}px, 0)`;
      const place = `translate3d(${ix.toFixed(1)}px, ${iy.toFixed(1)}px, 0)`;
      img.style.transform = place;
      vec.style.transform = place;
      paper.style.backgroundPosition = `${ix.toFixed(1)}px ${iy.toFixed(1)}px`; // the grain travels with the picture
      const limit = boundsRef?.current?.getBoundingClientRect().bottom;
      const cut = limit === undefined ? 0 : Math.max(0, y + R - limit);
      content.style.clipPath = cut > 0 ? `inset(0 0 ${cut.toFixed(1)}px 0)` : "";
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      x = e.clientX;
      y = e.clientY;
      queue();
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      over = true;
      x = e.clientX;
      y = e.clientY;
      if (!grainSet) {
        grainSet = true;
        const url = paperGrain();
        if (url) paper.style.backgroundImage = `url(${url})`;
      }
      window.addEventListener("scroll", queue, { passive: true });
      queue();
    };
    const onLeave = () => {
      over = false;
      window.removeEventListener("scroll", queue);
      show(false);
    };

    map.addEventListener("pointerenter", onEnter);
    map.addEventListener("pointermove", onMove, { passive: true });
    map.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      map.removeEventListener("pointerenter", onEnter);
      map.removeEventListener("pointermove", onMove);
      map.removeEventListener("pointerleave", onLeave);
      map.style.cursor = "";
    };
  }, [mapRef, stageRef, boundsRef, size, zoom]);

  // fetch and decode the vector map ahead of time: once the map is within a screen of the viewport, and only when the browser is idle
  useEffect(() => {
    const stage = stageRef.current;
    const vec = vecRef.current;
    if (!detailSrc || !stage || !vec || typeof IntersectionObserver === "undefined") return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let idle = 0;
    let cancelled = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
        const start = () => {
          const pre = new Image();
          pre.decoding = "async";
          pre.src = detailSrc;
          pre
            .decode()
            .then(() => {
              if (cancelled) return;
              vec.src = detailSrc; // goes on top of the bitmap; any part of it the browser has not drawn yet shows the bitmap through
              vec.style.visibility = "visible";
            })
            .catch(() => {});
        };
        idle = ric ? ric(start, { timeout: 4000 }) : window.setTimeout(start, 1500);
      },
      { rootMargin: "100% 0px 100% 0px" },
    );
    io.observe(stage);
    return () => {
      cancelled = true;
      io.disconnect();
      const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
      if (cic) cic(idle);
      else window.clearTimeout(idle);
    };
  }, [detailSrc, stageRef]);

  return (
    <div ref={lensRef} aria-hidden className="map-lens" data-on="0" style={{ width: size, height: size }}>
      <span className="map-lens-handle" style={{ left: size / 2 + (size / 2 + 40) * Math.SQRT1_2 - 9, top: size / 2 + (size / 2 + 40) * Math.SQRT1_2 - 46 }} />
      <div className="map-lens-glass">
        <div ref={contentRef} className="map-lens-content">
          <img ref={imgRef} src={src} alt="" draggable={false} decoding="async" className="map-lens-img" />
          <img ref={vecRef} alt="" draggable={false} decoding="async" className="map-lens-img" style={{ visibility: "hidden" }} />
          <div ref={paperRef} className="map-lens-paper" />
          <div className="map-lens-tint" />
        </div>
        <div className="map-lens-shade" />
      </div>
      <div className="map-lens-rim" />
    </div>
  );
}
