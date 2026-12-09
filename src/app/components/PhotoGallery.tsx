import { useEffect, useRef, useState } from "react";

const SANS = "'Roboto', sans-serif";
const GAP = 16;

export type GalleryPhoto = { src: string; alt: string; w: number; h: number };

/**
 * One photo at a time in a sideways track. Swipe, drag, use the arrow keys or tap a pagination dash.
 * Every photo shows its number in the top left corner when `numbered` is on (used while choosing which photos to keep).
 */
export function PhotoGallery({ photos, numbered = false, label }: { photos: GalleryPhoto[]; numbered?: boolean; label: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const step = () => {
    const first = trackRef.current?.querySelector<HTMLElement>("[data-photo]");
    return first ? first.offsetWidth + GAP : 1;
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => setActive(Math.round(track.scrollLeft / step()));
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, []);

  const go = (i: number) => {
    const n = Math.max(0, Math.min(photos.length - 1, i));
    trackRef.current?.scrollTo({ left: n * step(), behavior: "smooth" });
  };

  // drag with the mouse to move sideways (touch already scrolls)
  const drag = useRef<{ x: number; left: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    drag.current = { x: e.clientX, left: trackRef.current?.scrollLeft ?? 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (trackRef.current) trackRef.current.style.scrollSnapType = "none";
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !trackRef.current) return;
    trackRef.current.scrollLeft = drag.current.left - (e.clientX - drag.current.x);
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    drag.current = null;
    const track = trackRef.current;
    if (track) {
      track.style.scrollSnapType = "";
      go(Math.round(track.scrollLeft / step()));
    }
  };

  return (
    <div className="flex flex-col w-full" style={{ gap: 12 }}>
      <div
        ref={trackRef}
        role="region"
        aria-label={label}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            go(active + 1);
          }
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            go(active - 1);
          }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="noscrollbar"
        style={{ display: "flex", gap: GAP, overflowX: "auto", scrollSnapType: "x mandatory", scrollbarWidth: "none", cursor: "grab", outline: "none" }}
      >
        <style>{`.noscrollbar::-webkit-scrollbar{display:none}`}</style>
        {photos.map((p, i) => (
          <div
            key={p.src}
            data-photo
            className="shrink-0 relative w-full"
            style={{ scrollSnapAlign: "start", aspectRatio: "4 / 3", display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            <img
              decoding="async"
              src={p.src}
              alt={p.alt}
              width={p.w}
              height={p.h}
              loading={i === 0 ? "eager" : "lazy"}
              draggable={false}
              // Landscape photos fill the frame; portrait and square ones keep their own shape, centred, with no backdrop behind them.
              style={{ display: "block", height: "100%", width: "auto", maxWidth: "100%", objectFit: "contain", borderRadius: 10, userSelect: "none" }}
            />
            {numbered && (
              <span
                style={{
                  position: "absolute",
                  top: 12,
                  left: 12,
                  minWidth: 34,
                  height: 34,
                  padding: "0 10px",
                  borderRadius: 999,
                  background: "rgba(0,0,0,0.72)",
                  color: "#fff",
                  fontFamily: SANS,
                  fontWeight: 600,
                  fontSize: 16,
                  lineHeight: "34px",
                  textAlign: "center",
                }}
              >
                {i + 1}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center w-full" style={{ gap: 6 }} role="group" aria-label={`${label} pages`}>
        {photos.map((p, i) => (
          <button
            key={p.src}
            type="button"
            aria-label={`Photo ${i + 1} of ${photos.length}`}
            aria-current={i === active ? "step" : undefined}
            onClick={() => go(i)}
            className="border-none cursor-pointer"
            style={{ padding: "12px 0", background: "transparent" }}
          >
            <span
              style={{
                display: "block",
                width: i === active ? 26 : 14,
                height: 4,
                borderRadius: 2,
                background: i === active ? "var(--forest)" : "rgba(var(--ink-rgb),0.22)",
                transition: "width 250ms ease, background 250ms ease",
              }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
