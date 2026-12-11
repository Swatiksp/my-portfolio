import { useCallback, useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import type { KeyboardEvent, PointerEvent, ReactNode } from "react";
import { useViewportRange } from "../lib/useStableVh";
import { useIsMobile } from "../lib/useIsMobile";
import { useReducedMotion } from "motion/react";
import { PROGRESS_BAR_HEIGHT } from "./SectionProgressBar";
import { SddDiagram, IDEA_COLOR, STEP_IDEA, STEP_INFO } from "./SddDiagram";
import type { IdeaId, StepId } from "./SddDiagram";
import { SddViewer } from "./SddViewer";

const NAV_H = 66;
const CHROME = NAV_H + PROGRESS_BAR_HEIGHT;
const T_START = 0;
const T_END = 1;

const SANS = "'Roboto', sans-serif";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const stickyTopFor = (vh: number, stageH: number) =>
  CHROME + Math.max(12, (vh - CHROME - stageH) / 2);

/** What the idea text above the flow needs to follow the diagram: which idea is being traced, and a way to trace one. */
export type IdeaLink = {
  focus: IdeaId | null;
  /** Hovering an idea traces it while the pointer is there. */
  hover: (idea: IdeaId | null) => void;
  /** Clicking an idea keeps it traced until it is clicked again. */
  toggle: (idea: IdeaId) => void;
};

function HandleGlyph() {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" fill="none" aria-hidden>
      <path d="M6 1.5 1.5 6 6 10.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 1.5 16.5 6 12 10.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const LEGEND: { id: IdeaId; label: string }[] = [
  { id: "compiler", label: "Context compiler" },
  { id: "gating", label: "Assumption gating" },
];

function Legend({ link, onReplay, onExpand, expandRef }: { link: IdeaLink; onReplay?: () => void; onExpand?: () => void; expandRef?: Ref<HTMLButtonElement> }) {
  return (
    <div className="flex items-center justify-center flex-wrap" style={{ gap: 20 }}>
      {LEGEND.map((item) => (
        <button
          key={item.id}
          type="button"
          className="inline-flex items-center cursor-pointer"
          style={{ gap: 8, background: "none", border: 0, padding: 0, opacity: link.focus && link.focus !== item.id ? 0.45 : 1, transition: "opacity .2s" }}
          onPointerEnter={(e) => e.pointerType !== "touch" && link.hover(item.id)}
          onPointerLeave={(e) => e.pointerType !== "touch" && link.hover(null)}
          onFocus={() => link.hover(item.id)}
          onBlur={() => link.hover(null)}
          onClick={() => link.toggle(item.id)}
        >
          <span aria-hidden style={{ width: 14, height: 14, borderRadius: 4, background: IDEA_COLOR[item.id] }} />
          <span style={{ fontFamily: SANS, fontWeight: 400, fontSize: "var(--fs-sec, 13px)", lineHeight: "var(--lh-sec, 18px)", color: "var(--ink)" }}>
            {item.label}
          </span>
        </button>
      ))}
      {onReplay && (
        <button
          type="button"
          onClick={onReplay}
          className="inline-flex items-center cursor-pointer"
          style={{ gap: 6, background: "none", border: 0, padding: 0, fontFamily: SANS, fontWeight: 500, fontSize: "var(--fs-sec, 13px)", lineHeight: "var(--lh-sec, 18px)", color: "var(--ink)" }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden>
            <path d="M2.5 1.2v9.6L10.5 6z" />
          </svg>
          Replay the flow
        </button>
      )}
      {onExpand && (
        <button
          ref={expandRef}
          type="button"
          onClick={onExpand}
          className="inline-flex items-center cursor-pointer"
          style={{ gap: 6, background: "none", border: 0, padding: 0, fontFamily: SANS, fontWeight: 500, fontSize: "var(--fs-sec, 13px)", lineHeight: "var(--lh-sec, 18px)", color: "var(--ink)" }}
        >
          <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden>
            <path d="M8.5 1.5h4v4M5.5 12.5h-4v-4M12.5 1.5 8 6M1.5 12.5 6 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Full screen
        </button>
      )}
    </div>
  );
}

export function SddLifecycleCompare({ children }: { children: ReactNode | ((t: number, link: IdeaLink) => ReactNode) }) {
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const pinRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const expandRef = useRef<HTMLButtonElement>(null);
  const dragging = useRef(false);
  const stickyRef = useRef(CHROME);
  const started = useRef(false);
  const [t, setT] = useState(reduced ? 0.5 : T_START);
  const [frameW, setFrameW] = useState(0);
  const [stageH, setStageH] = useState(0);
  const [hover, setHover] = useState<IdeaId | null>(null);
  const [pinned, setPinned] = useState<IdeaId | null>(null);
  const [selected, setSelected] = useState<StepId | null>(null);
  const [run, setRun] = useState(0);
  const [viewer, setViewer] = useState(false);
  const { tall: vh, small: smallVh } = useViewportRange();

  const stickyTop = stickyTopFor(smallVh, stageH);
  stickyRef.current = stickyTop;
  const travel = Math.max(vh * 1.15, 720);

  // the idea being traced: what the pointer is on, else what was clicked, else the idea of the step that is open
  const focus: IdeaId | null = hover ?? pinned ?? (selected ? STEP_IDEA[selected] : null);
  const link: IdeaLink = {
    focus,
    hover: setHover,
    toggle: (idea) => setPinned((p) => (p === idea ? null : idea)),
  };

  useEffect(() => {
    const frame = frameRef.current;
    const stage = stageRef.current;
    const measure = () => {
      if (frame) setFrameW(frame.clientWidth);
      if (stage) setStageH(stage.offsetHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (frame) ro.observe(frame);
    if (stage) ro.observe(stage);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    if (reduced) return;
    const onScroll = () => {
      if (dragging.current) return;
      const pin = pinRef.current;
      if (!pin) return;
      const progressed = clamp((stickyRef.current - pin.getBoundingClientRect().top) / travel);
      setT(T_START + progressed * (T_END - T_START));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [reduced, travel]);

  // the pulse plays once when the flow first comes into view
  useEffect(() => {
    if (reduced) return;
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started.current) {
          started.current = true;
          setRun(1);
        }
      },
      { threshold: 0.6 },
    );
    io.observe(stage);
    return () => io.disconnect();
  }, [reduced]);

  // Escape lets go of a traced idea and closes the open step
  useEffect(() => {
    if (!pinned && !selected) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPinned(null);
      setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pinned, selected]);

  const selectStep = useCallback((id: StepId) => setSelected((s) => (s === id ? null : id)), []);

  const setFromClientX = (clientX: number) => {
    const frame = frameRef.current;
    if (!frame) return;
    const r = frame.getBoundingClientRect();
    setT(clamp((clientX - r.left) / r.width, T_START, T_END));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setFromClientX(e.clientX);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    setFromClientX(e.clientX);
  };
  const onPointerUp = () => {
    dragging.current = false;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setT((v) => clamp(v - 0.05, T_START, T_END));
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setT((v) => clamp(v + 0.05, T_START, T_END));
    }
  };

  const afterSide = t >= 0.5;
  const interactive = !mobile;

  const frame = (
    <div
      ref={frameRef}
      className="relative w-full select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="relative w-full overflow-hidden" style={{ background: "#fff", borderRadius: 15 }}>
        <SddDiagram variant="before" uid="sdd-b" pulse={{ active: !afterSide, run, reduced: !!reduced }} />
        <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${t * 100}%`, zIndex: 1 }}>
          <div className="absolute top-0 left-0 max-w-none h-full" style={{ width: frameW || undefined, background: "#fff" }}>
            <SddDiagram
              variant="after"
              uid="sdd-a"
              focus={focus}
              selected={selected}
              interactive={interactive}
              onHover={setHover}
              onSelect={selectStep}
              pulse={{ active: afterSide, run, reduced: !!reduced }}
            />
          </div>
        </div>
      </div>
      <div
        role="slider"
        aria-label="Compare standard SDD lifecycle with compiler and gating"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(t * 100)}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="absolute top-0 bottom-0 z-[3] cursor-ew-resize"
        style={{ left: `${t * 100}%`, width: 48, marginLeft: -24, touchAction: "none" }}
      >
        <span className="absolute inset-y-0 left-1/2" style={{ width: 1, background: "rgba(var(--ink-rgb),0.22)", transform: "translateX(-50%)" }} />
        <span
          className="absolute top-1/2 left-1/2 flex items-center justify-center"
          style={{
            width: 40,
            height: 40,
            transform: "translate(-50%, -50%)",
            borderRadius: 999,
            background: "#fff",
            border: "1px solid rgba(0,0,0,0.16)",
            boxShadow: "0 2px 12px rgba(0,0,0,0.16)",
            color: "#000",
          }}
        >
          <HandleGlyph />
        </span>
      </div>
    </div>
  );

  const muted = "rgba(var(--ink-rgb),var(--muted-a, 0.45))";
  const detail = selected && interactive ? STEP_INFO[selected] : null;
  const caption = detail ? (
    <p
      className="m-0 w-full text-center"
      style={{ fontFamily: SANS, fontWeight: 400, fontSize: "var(--fs-sec, 14px)", lineHeight: "var(--lh-sec, 20px)", color: "var(--ink)" }}
    >
      <span aria-hidden style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: IDEA_COLOR[STEP_IDEA[selected!]], marginRight: 8 }} />
      <b style={{ fontWeight: 700 }}>{detail.name}.</b> {detail.text}{" "}
      <button
        type="button"
        onClick={() => setSelected(null)}
        className="cursor-pointer"
        style={{ background: "none", border: 0, padding: 0, font: "inherit", color: muted, textDecoration: "underline" }}
      >
        Close
      </button>
    </p>
  ) : (
    <p
      className="m-0 w-full text-center"
      style={{ fontFamily: SANS, fontWeight: 400, fontSize: "var(--fs-sec, 13px)", lineHeight: "var(--lh-sec, 18px)", color: muted }}
    >
      {mobile
        ? "Scroll, or drag the handle, to see where the two ideas sit in the flow. Open it full screen to pan and zoom."
        : "Scroll, or drag the handle, to see where the two ideas sit in the flow. Click a coloured step to see what it does."}
    </p>
  );

  const stage = (
    <div ref={stageRef} className="sdd-stage flex flex-col items-center w-full text-center" style={{ gap: 20 }}>
      {typeof children === "function" ? children(t, link) : children}
      <p
        className="m-0 w-full text-center"
        aria-live="polite"
        style={{ fontFamily: SANS, fontWeight: 500, fontSize: "var(--fs-body, 18px)", lineHeight: "var(--lh-body, 24px)", color: "var(--ink)" }}
      >
        {t >= 0.5 ? "After implementing idea" : "Before implementing idea"}
      </p>
      {frame}
      <Legend link={link} onReplay={reduced ? undefined : () => setRun((r) => Math.max(1, r + 1))} onExpand={mobile ? () => setViewer(true) : undefined} expandRef={expandRef} />
      {/* room for the longest explanation, so opening a step does not move the page */}
      <div className="w-full" aria-live="polite" style={{ minHeight: mobile ? undefined : 60 }}>
        {caption}
      </div>
    </div>
  );

  const viewerEl = viewer ? (
    <SddViewer
      onClose={() => {
        setViewer(false);
        window.setTimeout(() => expandRef.current?.focus(), 0);
      }}
    />
  ) : null;

  if (reduced) {
    return (
      <div className="w-full">
        {stage}
        {viewerEl}
      </div>
    );
  }

  const ready = stageH > 0;

  return (
    <div ref={pinRef} className="relative w-full" style={{ height: ready ? stageH + travel : undefined }}>
      <div className="sticky w-full" style={{ top: stickyTop }}>
        {stage}
      </div>
      {viewerEl}
    </div>
  );
}
