import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SddDiagram } from "./SddDiagram";

/**
 * The two flows full screen, for a phone: stacked, big enough to read, dragged to pan and pinched (or +/−) to zoom.
 * Native scrolling does the panning; two fingers are handled here.
 */

const SANS = "'Roboto', sans-serif";
const BASE = 1500; // px a diagram is wide at zoom 1: its labels come out about 17px
const MIN = 0.5;
const MAX = 2.4;
const clamp = (v: number) => Math.min(MAX, Math.max(MIN, v));

function RoundButton({ label, onClick, children, buttonRef }: { label: string; onClick: () => void; children: React.ReactNode; buttonRef?: React.Ref<HTMLButtonElement> }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex items-center justify-center cursor-pointer"
      style={{ width: 40, height: 40, borderRadius: 999, border: "1px solid rgba(0,0,0,0.14)", background: "#fff", color: "#000", fontFamily: SANS, fontSize: 20, lineHeight: 1, padding: 0 }}
    >
      {children}
    </button>
  );
}

export function SddViewer({ onClose }: { onClose: () => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [zoom, setZoom] = useState(0.9);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  // the point of the content that stays under the fingers while the zoom changes
  const anchor = useRef<{ cx: number; cy: number; mx: number; my: number } | null>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    closeBtn.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const zoomTo = useCallback((next: number, mx: number, my: number) => {
    const el = scroller.current;
    if (!el) return;
    const z = zoomRef.current;
    const nz = clamp(next);
    if (nz === z) return;
    anchor.current = { cx: (el.scrollLeft + mx) / z, cy: (el.scrollTop + my) / z, mx, my };
    setZoom(nz);
  }, []);

  useLayoutEffect(() => {
    const el = scroller.current;
    const a = anchor.current;
    if (!el || !a) return;
    el.scrollLeft = a.cx * zoom - a.mx;
    el.scrollTop = a.cy * zoom - a.my;
    anchor.current = null;
  }, [zoom]);

  // two fingers pinch; one finger is left to the browser's own scrolling
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let startDist = 0;
    let startZoom = 1;
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        startDist = dist(e.touches);
        startZoom = zoomRef.current;
      }
    };
    const onMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !startDist) return;
      if (e.cancelable) e.preventDefault();
      const r = el.getBoundingClientRect();
      const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left;
      const my = (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top;
      zoomTo(startZoom * (dist(e.touches) / startDist), mx, my);
    };
    const onEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) startDist = 0;
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [zoomTo]);

  const step = (factor: number) => {
    const el = scroller.current;
    if (!el) return;
    zoomTo(zoomRef.current * factor, el.clientWidth / 2, el.clientHeight / 2);
  };

  const label = { fontFamily: SANS, fontWeight: 500, fontSize: 16, lineHeight: "22px", color: "#000", margin: "0 0 8px" } as const;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="The spec-driven flow, full screen" className="fixed inset-0 flex flex-col" style={{ zIndex: 100, background: "#fff" }}>
      <div className="flex items-center justify-between" style={{ padding: "10px 12px 10px 16px", borderBottom: "1px solid rgba(0,0,0,0.08)", gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontFamily: SANS, fontWeight: 700, fontSize: 16, lineHeight: "22px", color: "#000", margin: 0 }}>Spec-driven flow</p>
          <p style={{ fontFamily: SANS, fontSize: 13, lineHeight: "18px", color: "rgba(0,0,0,0.55)", margin: 0 }}>Drag to move around, pinch or use + and − to zoom.</p>
        </div>
        <div className="flex items-center" style={{ gap: 8 }}>
          <RoundButton label="Zoom out" onClick={() => step(1 / 1.25)}>−</RoundButton>
          <RoundButton label="Zoom in" onClick={() => step(1.25)}>+</RoundButton>
          <RoundButton label="Close" onClick={onClose} buttonRef={closeBtn}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
              <path d="M3 3l10 10M13 3 3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </RoundButton>
        </div>
      </div>
      <div ref={scroller} className="flex-1 overflow-auto" style={{ touchAction: "pan-x pan-y", overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}>
        <div style={{ width: BASE * zoom + 32, padding: 16, boxSizing: "border-box" }}>
          <p style={label}>Before implementing idea</p>
          <div style={{ width: BASE * zoom }}>
            <SddDiagram variant="before" uid="sdd-vb" />
          </div>
          <p style={{ ...label, marginTop: 28 }}>After implementing idea</p>
          <div style={{ width: BASE * zoom }}>
            <SddDiagram variant="after" uid="sdd-va" />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
