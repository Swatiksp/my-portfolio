import { useState } from "react";
import { useIsMobile } from "../lib/useIsMobile";
import { TypeIn, typeDuration } from "./TypeIn";
import { HaloScene, hasScene } from "./HaloFlowScenes";

/* The Halo task flow, short and interactive. The chart runs in three rows (start and input, build the deck, pitch)
   instead of one long column. Hover (or focus, or tap) a step and a tooltip opens beside it saying what happens there;
   it loads the way the page's sections do: the title types in out of a blur, then the text rises into place.
   Cheap by design: one SVG, a little state that changes only when you move to another step, CSS for the motion
   (only the short title is split into letters). A phone gets a tappable list of the same steps, because a chart this
   wide would be too small to read. */

const FONT = "'Roboto', sans-serif";

const C = {
  pillStart: "#5C5C5C",
  process: "#2A2A2A",
  white: "#FFFFFF",
  prepareStroke: "#A3A3A3",
  diamond: "#6A6A6A",
  onDark: "#FFFFFF",
  onLight: "#000000",
  arrow: "#4A4A4A",
  label: "#3A3A3A",
  ring: "#2a6a45",
};

type StepId =
  | "home"
  | "input"
  | "choose"
  | "speak"
  | "type"
  | "prepare"
  | "deck"
  | "build"
  | "view"
  | "satisfied"
  | "meeting"
  | "finder"
  | "found"
  | "end";

type Step = { id: StepId; tag: string; title: string; text: string };

/** What happens at each step, in the order a sales executive meets them. */
const STEPS: Step[] = [
  { id: "home", tag: "Start", title: "Homepage", text: "Where a sales executive starts. They open Halo Conversations inside Showcase and begin a new client conversation." },
  { id: "input", tag: "Decision", title: "Input", text: "The first choice: tell Halo about the client by talking or by typing. Both ways end up in the same place." },
  { id: "choose", tag: "Talk path", title: "Choose a voice", text: "Pick how Halo sounds. There are four tones, the ones testers preferred: Wave, Grove, Canyon and Meadow. Changing voices resets the conversation." },
  { id: "speak", tag: "Talk path", title: "Speak the brief", text: "The executive describes the client out loud, and Halo listens and writes down what it hears." },
  { id: "type", tag: "Type path", title: "Type client needs and description", text: "The same brief, written instead of spoken: what the client needs and a short description of them." },
  { id: "prepare", tag: "Both paths meet", title: "Prepare", text: "Before anything is built, Halo points the executive to three resources for researching the client: Microsoft Propensity Data, Sales Innovation Navigator and Demand Base." },
  { id: "deck", tag: "Deck builder", title: "Three questions", text: "Three questions shape the deck: which industry the client is in, which Halo conversations to have, and which areas the client is likely to care about." },
  { id: "build", tag: "Build", title: "Build deck", text: "Copilot turns those answers into an industry-specific sales deck." },
  { id: "view", tag: "Review", title: "View generated deck", text: "The executive looks through the slides Copilot made, and can open them in PowerPoint." },
  { id: "satisfied", tag: "Decision", title: "Satisfied with the deck?", text: "If not, they go back to Build deck and try again. If so, they move on to the client." },
  { id: "meeting", tag: "Pitch", title: "Set meeting with client", text: "With a deck they are happy with, the executive books time with the client." },
  { id: "finder", tag: "Pitch", title: "Solution Finder", text: "After the client conversation, the executive opens the Solution Finder Tool and ticks which unmet needs the client has." },
  { id: "found", tag: "Pitch", title: "Found solutions to pitch", text: "Halo suggests offerings that look like a good fit for the client, with the priority ones marked, and who to reach out to." },
  { id: "end", tag: "End", title: "Solution Pitched", text: "The executive pitches the solutions to the client, and the journey ends here." },
];
const BY_ID = Object.fromEntries(STEPS.map((s) => [s.id, s])) as Record<StepId, Step>;

type Shape =
  | { kind: "pill" | "process"; x: number; y: number; w: number; h: number }
  | { kind: "diamond"; cx: number; cy: number; rx: number; ry: number };
type Def = Shape & { lines: string[]; fill?: string; text?: string; stroke?: string; size?: number; gap?: number };

// Three rows in a 1040 x 490 box. Row 1: start, the input choice, then Talk (top) or Type (bottom) meeting at Prepare.
// Row 2 runs right to left: the deck. Row 3 runs left to right: the pitch.
const G: Record<StepId, Def> = {
  home: { kind: "pill", x: 10, y: 97, w: 140, h: 46, lines: ["Homepage"], fill: C.pillStart, size: 15 },
  input: { kind: "diamond", cx: 250, cy: 120, rx: 62, ry: 44, lines: ["Input"], size: 16 },
  choose: { kind: "process", x: 350, y: 27, w: 170, h: 66, lines: ["Choose a voice", "Wave, Grove,", "Canyon, Meadow"], size: 13, gap: 16 },
  speak: { kind: "process", x: 570, y: 32, w: 170, h: 56, lines: ["Speak the brief", "I'm listening"], size: 13, gap: 17 },
  type: { kind: "process", x: 350, y: 152, w: 170, h: 56, lines: ["Type client needs", "and description"], size: 13, gap: 17 },
  prepare: { kind: "process", x: 845, y: 92, w: 190, h: 56, lines: ["Prepare", "Prerequisite resources"], size: 13, gap: 17, fill: C.white, text: C.onLight, stroke: C.prepareStroke },
  deck: { kind: "process", x: 850, y: 282, w: 180, h: 66, lines: ["Deck builder", "Industry, offerings,", "constraints"], size: 13, gap: 16 },
  build: { kind: "process", x: 588, y: 287, w: 150, h: 56, lines: ["Build deck"], size: 14 },
  view: { kind: "process", x: 306, y: 287, w: 170, h: 56, lines: ["View generated", "deck"], size: 13, gap: 17 },
  satisfied: { kind: "diamond", cx: 102, cy: 315, rx: 92, ry: 52, lines: ["Satisfied", "with the deck?"], size: 13, gap: 16 },
  meeting: { kind: "process", x: 17, y: 417, w: 170, h: 56, lines: ["Set meeting", "with client"], size: 13, gap: 17 },
  finder: { kind: "process", x: 305, y: 417, w: 170, h: 56, lines: ["Solution Finder", "From prior choices"], size: 13, gap: 17 },
  found: { kind: "process", x: 593, y: 417, w: 170, h: 56, lines: ["Found solutions", "to pitch"], size: 13, gap: 17 },
  end: { kind: "pill", x: 880, y: 422, w: 150, h: 46, lines: ["Solution Pitched"], fill: C.pillStart, size: 14 },
};

function Lines({ x, y, lines, fill, size = 14, gap = 18 }: { x: number; y: number; lines: string[]; fill: string; size?: number; gap?: number }) {
  const start = y - ((lines.length - 1) * gap) / 2;
  return (
    <text x={x} y={start} textAnchor="middle" dominantBaseline="middle" fill={fill} fontSize={size} fontFamily={FONT} fontWeight={500} style={{ pointerEvents: "none" }}>
      {lines.map((line, i) => (
        <tspan key={`${line}-${i}`} x={x} dy={i === 0 ? 0 : gap}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function Node({ id, on, dim, onShow, onHide }: { id: StepId; on: boolean; dim: boolean; onShow: (id: StepId) => void; onHide: () => void }) {
  const d = G[id];
  const step = BY_ID[id];
  const fill = d.fill ?? (d.kind === "diamond" ? C.diamond : C.process);
  const text = d.text ?? C.onDark;
  let shape;
  let ring;
  let cx: number;
  let cy: number;
  if (d.kind === "diamond") {
    const pts = (g: number) => `${d.cx},${d.cy - d.ry - g} ${d.cx + d.rx + g},${d.cy} ${d.cx},${d.cy + d.ry + g} ${d.cx - d.rx - g},${d.cy}`;
    shape = <polygon points={pts(0)} fill={fill} />;
    ring = <polygon points={pts(6)} fill="none" stroke={C.ring} strokeWidth={2.5} strokeLinejoin="round" style={{ opacity: on ? 1 : 0, transition: "opacity 0.15s ease" }} />;
    cx = d.cx;
    cy = d.cy;
  } else {
    const r = d.kind === "pill" ? d.h / 2 : 8;
    shape = <rect x={d.x} y={d.y} width={d.w} height={d.h} rx={r} fill={fill} stroke={d.stroke} strokeWidth={d.stroke ? 2 : 0} />;
    ring = <rect x={d.x - 5} y={d.y - 5} width={d.w + 10} height={d.h + 10} rx={r + 5} fill="none" stroke={C.ring} strokeWidth={2.5} style={{ opacity: on ? 1 : 0, transition: "opacity 0.15s ease" }} />;
    cx = d.x + d.w / 2;
    cy = d.y + d.h / 2;
  }
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${step.title}. ${step.text}`}
      className="halo-flow-node"
      onPointerEnter={(e) => e.pointerType !== "touch" && onShow(id)}
      onPointerLeave={(e) => e.pointerType !== "touch" && onHide()}
      onFocus={() => onShow(id)}
      onBlur={onHide}
      onClick={() => onShow(id)}
      style={{ cursor: "pointer", opacity: dim ? 0.45 : 1, transition: "opacity 0.18s ease", outline: "none" }}
    >
      {ring}
      {shape}
      <Lines x={cx} y={cy} lines={d.lines} fill={text} size={d.size} gap={d.gap} />
      {/* a larger invisible target, so a small box is easy to land on */}
      {d.kind === "diamond" ? (
        <rect x={d.cx - d.rx} y={d.cy - d.ry} width={d.rx * 2} height={d.ry * 2} fill="transparent" />
      ) : (
        <rect x={d.x - 4} y={d.y - 4} width={d.w + 8} height={d.h + 8} fill="transparent" />
      )}
    </g>
  );
}

function EdgeLabel({ x, y, children, anchor = "middle" }: { x: number; y: number; children: string; anchor?: "middle" | "start" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="middle" fill={C.label} fontSize={14} fontFamily={FONT} fontWeight={600} style={{ pointerEvents: "none" }}>
      {children}
    </text>
  );
}

const VB_W = 1040;
const VB_H = 490;
const TIP_W = 300; // a tooltip with a screen in it is wider
const TIP_W_SCENE = 340;

/** Where a step sits in the chart, as fractions of it, so the tooltip can be placed with plain percentages. */
function anchorOf(id: StepId) {
  const d = G[id];
  if (d.kind === "diamond") return { cx: d.cx, top: d.cy - d.ry, bottom: d.cy + d.ry };
  return { cx: d.x + d.w / 2, top: d.y, bottom: d.y + d.h };
}

/** The tooltip for the step you are on: opens above its box (below, for the top row), kept inside the chart's width. It
    is remounted for each step, so the loading motion plays every time. */
function Tip({ id }: { id: StepId }) {
  const step = BY_ID[id];
  const scene = hasScene(id);
  const tw = scene ? TIP_W_SCENE : TIP_W;
  const a = anchorOf(id);
  const below = a.top < 200;
  const x = (a.cx / VB_W) * 100;
  const y = ((below ? a.bottom : a.top) / VB_H) * 100;
  const typed = Math.round(typeDuration(step.title));
  return (
    <div
      key={id}
      role="tooltip"
      className="halo-tip"
      style={{
        left: `clamp(${tw / 2 + 4}px, ${x}%, calc(100% - ${tw / 2 + 4}px))`,
        top: `${y}%`,
        width: tw,
        marginTop: below ? 14 : -14,
        transform: below ? "translateX(-50%)" : "translate(-50%, -100%)",
        fontFamily: FONT,
      }}
    >
      {scene && (
        <div className="halo-tip-scene" style={{ borderRadius: 10, overflow: "hidden", marginBottom: 10, lineHeight: 0 }}>
          <HaloScene id={id} />
        </div>
      )}
      <span style={{ display: "block", fontSize: "var(--fs-label, 12px)", lineHeight: "16px", fontWeight: 600, color: "var(--forest)" }}>{step.tag}</span>
      <span style={{ display: "block", fontSize: 18, lineHeight: "26px", fontWeight: 500, color: "var(--ink)" }}>
        <TypeIn text={step.title} blur />
      </span>
      <span className="halo-tip-body" style={{ display: "block", fontSize: 15, lineHeight: "23px", color: "var(--ink)", ["--d" as string]: `${Math.min(typed, 450)}ms` }}>
        {step.text}
      </span>
    </div>
  );
}

/** Phone: the same steps as a list. Tap one to open what happens there. */
function StepList() {
  const [open, setOpen] = useState<StepId | null>(null);
  return (
    <ul className="m-0 p-0 list-none w-full" style={{ fontFamily: FONT }}>
      {STEPS.map((s, i) => {
        const isOpen = open === s.id;
        return (
          <li key={s.id} style={{ borderTop: i === 0 ? "none" : "1px solid rgba(var(--ink-rgb),0.12)" }}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : s.id)}
              className="w-full text-left flex items-baseline cursor-pointer border-none bg-transparent"
              style={{ gap: 12, padding: "12px 0", color: "var(--ink)", fontFamily: FONT }}
            >
              <span style={{ width: 22, flex: "none", fontSize: 13, color: "rgba(var(--ink-rgb),0.6)" }}>{i + 1}</span>
              <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: "22px", fontWeight: 500 }}>{s.title}</span>
              <span aria-hidden style={{ flex: "none", fontSize: 18, lineHeight: "22px" }}>
                {isOpen ? "–" : "+"}
              </span>
            </button>
            {isOpen && (
              <p className="m-0" style={{ padding: "0 0 14px 34px", fontSize: 15, lineHeight: "24px", color: "var(--ink)" }}>
                <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--forest)", marginBottom: 2 }}>{s.tag}</span>
                {s.text}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function HaloTaskFlow() {
  const mobile = useIsMobile();
  const [active, setActive] = useState<StepId | null>(null); // the step under the pointer or focus: it is outlined, the rest dim, and its tooltip is open
  if (mobile) return <StepList />;

  const show = (id: StepId) => setActive(id);
  const hide = () => setActive(null);
  const arrow = "url(#halo-flow-arrow)";
  const ids = Object.keys(G) as StepId[];

  return (
    <div className="w-full flex flex-col" style={{ gap: 12 }}>
      <div className="relative w-full">
      <svg viewBox={`0 0 ${VB_W} ${VB_H}`} role="group" onPointerDown={(e) => e.target === e.currentTarget && hide()} aria-labelledby="halo-task-flow-title halo-task-flow-desc" style={{ display: "block", width: "100%", minWidth: 720, height: "auto" }}>
        <title id="halo-task-flow-title">Halo Conversations proposed task flow</title>
        <desc id="halo-task-flow-desc">
          Start on the homepage and enter a client prompt. Input is a decision: Talk or Type. Talk continues by choosing a voice (Wave, Grove, Canyon or Meadow), then speaking the brief. Type continues by typing the client needs and description. The paths merge at Prepare, then Deck builder, Build deck, and View the generated deck. If the deck is not satisfactory, return to Build deck. If it is, set a meeting with the client, use Solution Finder, and pitch the found solutions. The journey ends when the solutions are pitched. Each step can be focused to read what happens there.
        </desc>

        <defs>
          <marker id="halo-flow-arrow" markerUnits="userSpaceOnUse" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="11" markerHeight="11" orient="auto">
            <path d="M 0 0.4 L 10 5 L 0 9.6 Z" fill={C.arrow} />
          </marker>
        </defs>

        <g fill="none" stroke={C.arrow} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 150 120 H 187" markerEnd={arrow} />
          <path d="M 250 76 V 60 H 349" markerEnd={arrow} />
          <path d="M 520 60 H 569" markerEnd={arrow} />
          <path d="M 250 164 V 180 H 349" markerEnd={arrow} />
          <path d="M 740 60 H 800 V 120" />
          <path d="M 520 180 H 800 V 120" />
          <path d="M 800 120 H 844" markerEnd={arrow} />
          <path d="M 940 148 V 281" markerEnd={arrow} />
          <path d="M 850 315 H 739" markerEnd={arrow} />
          <path d="M 588 315 H 477" markerEnd={arrow} />
          <path d="M 306 315 H 195" markerEnd={arrow} />
          <path d="M 102 367 V 416" markerEnd={arrow} />
          <path d="M 102 263 V 238 H 663 V 286" markerEnd={arrow} />
          <path d="M 187 445 H 304" markerEnd={arrow} />
          <path d="M 475 445 H 592" markerEnd={arrow} />
          <path d="M 763 445 H 879" markerEnd={arrow} />
        </g>
        <circle cx={800} cy={120} r={4.5} fill={C.arrow} />

        <EdgeLabel x={300} y={46}>
          Talk
        </EdgeLabel>
        <EdgeLabel x={300} y={198}>
          Type
        </EdgeLabel>
        <EdgeLabel x={114} y={392} anchor="start">
          Yes
        </EdgeLabel>
        <EdgeLabel x={382} y={226}>
          No
        </EdgeLabel>

        {ids.map((id) => (
          <Node key={id} id={id} on={active === id} dim={active !== null && active !== id} onShow={show} onHide={hide} />
        ))}
      </svg>
      {active && <Tip id={active} />}
      </div>
      <p className="m-0 text-center" style={{ fontFamily: FONT, fontSize: "var(--fs-sec, 14px)", lineHeight: "20px", color: "rgba(var(--ink-rgb),0.6)" }}>
        Hover over a step, or tap one, to see what happens there.
      </p>
    </div>
  );
}
