import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import type { KeyboardEvent, MutableRefObject, ReactNode } from "react";

/**
 * The two spec-driven-development flows in "What I developed", drawn as SVG so every step can sit in a glass frame
 * (the Figma "Frame 14" treatment: a pale translucent frame with a soft edge shadow around a dark step).
 * The two ideas are coloured like the research clusters they came from (see ResearchStory / .glow-red, .glow-violet):
 * the context compiler is the red of "Context and dependency gaps", assumption gating the violet of "Intent and traceability".
 * Both flows share one coordinate space and keep the shared steps in the same place, so the compare slider lines up.
 *
 * Interaction: the idea steps can be hovered, focused and clicked (linked to the idea text and to a short example), and
 * a pulse can travel the flow from the first step to the last, lighting each step as it passes.
 */

export const IDEA_RED = "#e8402f"; // between the research card's #ff5a47 and #d92d20
export const IDEA_VIOLET = "#8838f8";

export type IdeaId = "compiler" | "gating";
export type StepId = "compiler" | "approve" | "review" | "happy2" | "update";

export const IDEA_COLOR: Record<IdeaId, string> = { compiler: IDEA_RED, gating: IDEA_VIOLET };
export const STEP_IDEA: Record<StepId, IdeaId> = { compiler: "compiler", approve: "gating", review: "gating", happy2: "gating", update: "gating" };

/** What each idea step does, in a line or two. The example is an illustration, not a real spec. */
export const STEP_INFO: Record<StepId, { name: string; text: string }> = {
  compiler: {
    name: "Context Compiler",
    text: "Reads the spec against the repo and drafts a suggested line for each gap, such as “If payment fails, show the error and keep the cart.”",
  },
  approve: {
    name: "Approve Lines",
    text: "The engineer goes through the suggested lines and approves the ones that matter before anything moves on.",
  },
  review: {
    name: "Review Panel",
    text: "Holds the handoff. Blocking lines must be approved; optional ones travel on, labelled Still open.",
  },
  happy2: {
    name: "Happy?",
    text: "The engineer’s call. Not happy sends the spec back to edit; happy releases it to tasks.",
  },
  update: {
    name: "Update Spec",
    text: "Approved decisions are written back into the spec, so the reasons are not left in a private chat.",
  },
};

const W = 2610;
const H = 820;
const SANS = "'Roboto', sans-serif";
const PAD = 20; // the frame is this far outside its step
const GRAY = "#7a7a7e";
const LOOP = "#f2481f"; // the "No" loops back to an edit
const INK = "#1f1f22";

type Kind = "dark" | "red" | "violet";

/* ---------- geometry ---------- */

const ROW = 400; // centre line of the main row
const NH = 104; // pill height
const EDIT_Y = 36;
const COL_X = 2334;
const COL_W = 230;
const COL_H = 96;
const COL_Y = [36, 246, 456, 666];
const P = { x: 26, w: 230 }; // Prompt Spec (every pill is as wide as Requirements)
const R = { x: 396, w: 230 }; // Requirements: the width every pill shares
const H1 = 903; // first decision
const E1 = { x: 788, w: 230 }; // first edit
const D = { x: 1180, w: 230 }; // Design
const RV = { x: 1550, w: 230 }; // Review panel / second edit
const H2_AFTER = 2057;
const H2_BEFORE = 1665;
const DIA_A = 112;
const DIA_B = 58;
const FA = 165; // arrow clearance from a diamond's centre, sideways
const FB = 86; // and vertically
const M = PAD + 8; // arrow clearance from a pill
const LOW_Y = 600; // the two-line steps on the lower row
const colCx = COL_X + COL_W / 2;

type Node = { name: string; kind: Kind; lines: string[]; stepId?: StepId } & (
  | { shape: "pill"; x: number; y: number; w: number; h: number }
  | { shape: "diamond"; cx: number; cy: number }
);

function nodesFor(after: boolean): Node[] {
  const list: Node[] = [
    { name: "prompt", shape: "pill", x: P.x, y: ROW - NH / 2, w: P.w, h: NH, kind: "dark", lines: ["Prompt Spec"] },
    { name: "requirements", shape: "pill", x: R.x, y: ROW - NH / 2, w: R.w, h: NH, kind: "dark", lines: ["Requirements"] },
    { name: "edit1", shape: "pill", x: E1.x, y: EDIT_Y, w: E1.w, h: NH, kind: "dark", lines: ["Edit"] },
    { name: "happy1", shape: "diamond", cx: H1, cy: ROW, kind: "dark", lines: ["Happy"] },
    { name: "design", shape: "pill", x: D.x, y: ROW - NH / 2, w: D.w, h: NH, kind: "dark", lines: ["Design"] },
    { name: "edit2", shape: "pill", x: RV.x, y: EDIT_Y, w: RV.w, h: NH, kind: "dark", lines: ["Edit"] },
  ];
  if (after) {
    list.push(
      { name: "compiler", shape: "pill", x: E1.x, y: LOW_Y, w: E1.w, h: 136, kind: "red", lines: ["Context", "Compiler"], stepId: "compiler" },
      { name: "approve", shape: "pill", x: D.x, y: LOW_Y, w: D.w, h: 136, kind: "violet", lines: ["Approve", "Lines"], stepId: "approve" },
      { name: "review", shape: "pill", x: RV.x, y: ROW - 68, w: RV.w, h: 136, kind: "violet", lines: ["Review", "Panel"], stepId: "review" },
    );
  }
  list.push({ name: "happy2", shape: "diamond", cx: after ? H2_AFTER : H2_BEFORE, cy: ROW, kind: after ? "violet" : "dark", lines: ["Happy"], stepId: after ? "happy2" : undefined });
  ["Tasks", "Implement", "Verify", "Update Spec"].forEach((label, i) => {
    const last = i === 3;
    list.push({ name: `col${i}`, shape: "pill", x: COL_X, y: COL_Y[i], w: COL_W, h: COL_H, kind: after && last ? "violet" : "dark", lines: [label], stepId: after && last ? "update" : undefined });
  });
  return list;
}

const centreOf = (n: Node) => (n.shape === "pill" ? { cx: n.x + n.w / 2, cy: n.y + n.h / 2 } : { cx: n.cx, cy: n.cy });

/** The route the pulse takes: through the middle of every step it passes, with the corners rounded. */
function pulsePath(after: boolean) {
  const h2 = after ? H2_AFTER : H2_BEFORE;
  const pts: [number, number][] = [
    [P.x + P.w / 2, ROW],
    [R.x + R.w / 2, ROW],
    [H1, ROW],
  ];
  if (after) pts.push([H1, LOW_Y + 68], [D.x + D.w / 2, LOW_Y + 68], [D.x + D.w / 2, ROW], [RV.x + RV.w / 2, ROW]);
  else pts.push([D.x + D.w / 2, ROW]);
  pts.push([h2, ROW], [h2 + FA + 8, ROW]);
  const r = 40;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1];
    const [x, y] = pts[i];
    const [nx, ny] = pts[i + 1];
    const a = Math.hypot(x - px, y - py);
    const b = Math.hypot(nx - x, ny - y);
    const ra = Math.min(r, a / 2);
    const rb = Math.min(r, b / 2);
    d += ` L${x - ((x - px) / a) * ra} ${y - ((y - py) / a) * ra} Q${x} ${y} ${x + ((nx - x) / b) * rb} ${y + ((ny - y) / b) * rb}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  d += ` L${lx} ${ly}`;
  d += after ? ` C${h2 + FA + 70} ${ROW} 2296 230 2306 132` : ` C2060 ${ROW} 2220 250 2306 132`;
  d += ` L${colCx} ${COL_Y[0] + COL_H / 2} L${colCx} ${COL_Y[3] + COL_H / 2}`;
  return d;
}

/* ---------- shared state ---------- */

type Ctx = {
  uid: string;
  focus: IdeaId | null;
  selected: StepId | null;
  interactive: boolean;
  onHover?: (idea: IdeaId | null) => void;
  onSelect?: (step: StepId) => void;
  rings: MutableRefObject<Record<string, SVGElement | null>>;
};
const DiagramCtx = createContext<Ctx>(null as unknown as Ctx);

/* ---------- pieces ---------- */

function Dim({ idea, children }: { idea?: IdeaId; children: ReactNode }) {
  const { focus } = useContext(DiagramCtx);
  const off = focus != null && idea !== focus;
  return <g style={{ opacity: off ? 0.16 : 1, transition: "opacity .25s" }}>{children}</g>;
}

function Label({ lines, x, y, size = 30, fill = "#fff" }: { lines: string[]; x: number; y: number; size?: number; fill?: string }) {
  const lh = size * 1.22;
  const top = y - ((lines.length - 1) * lh) / 2;
  return (
    <text x={x} y={top} textAnchor="middle" dominantBaseline="central" fontFamily={SANS} fontWeight={700} fontSize={size} fill={fill}>
      {lines.map((l, i) => (
        <tspan key={l} x={x} dy={i === 0 ? 0 : lh}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

const glassFill = (kind: Kind) => (kind === "red" ? "#ffd8d2" : kind === "violet" ? "#e4d3ff" : "#fff");

/** The selection ring of a diamond step: the diamond pushed out by `d`, its four corners rounded, so it follows the frame's shape. */
function diamondRing(cx: number, cy: number, d: number) {
  const len = Math.hypot(DIA_A, DIA_B);
  const a = DIA_A + (d * len) / DIA_B;
  const b = DIA_B + (d * len) / DIA_A;
  const v: [number, number][] = [
    [cx, cy - b],
    [cx + a, cy],
    [cx, cy + b],
    [cx - a, cy],
  ];
  const cut = (from: [number, number], to: [number, number], c: number): [number, number] => {
    const l = Math.hypot(to[0] - from[0], to[1] - from[1]);
    return [from[0] + ((to[0] - from[0]) / l) * c, from[1] + ((to[1] - from[1]) / l) * c];
  };
  const cs = [26, 40, 26, 40]; // the sharp left and right corners are cut further back than the blunt top and bottom
  let path = "";
  for (let i = 0; i < 4; i++) {
    const prev = v[(i + 3) % 4];
    const next = v[(i + 1) % 4];
    const p1 = cut(v[i], prev, cs[i]);
    const p2 = cut(v[i], next, cs[i]);
    path += `${i === 0 ? "M" : "L"}${p1[0].toFixed(1)} ${p1[1].toFixed(1)} Q${v[i][0]} ${v[i][1]} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} `;
  }
  return path + "Z";
}

/** Wraps a step so it can be hovered, focused and clicked when it belongs to one of the ideas. */
function Hit({ node, bounds, children }: { node: Node; bounds: { x: number; y: number; w: number; h: number }; children: ReactNode }) {
  const ctx = useContext(DiagramCtx);
  const stepId = node.stepId;
  const idea = stepId ? STEP_IDEA[stepId] : undefined;
  const dim = ctx.focus != null && idea !== ctx.focus;
  const clickable = ctx.interactive && !!stepId;
  const selected = !!stepId && ctx.selected === stepId;
  const common = { style: { opacity: dim ? 0.28 : 1, transition: "opacity .25s" } };
  if (!clickable || !stepId || !idea) return <g {...common}>{children}</g>;
  const act = () => ctx.onSelect?.(stepId);
  return (
    <g
      {...common}
      className="sdd-hit"
      role="button"
      tabIndex={0}
      aria-label={`${STEP_INFO[stepId].name}: show what it does`}
      aria-pressed={selected}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") ctx.onHover?.(idea);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "touch") ctx.onHover?.(null);
      }}
      onFocus={() => ctx.onHover?.(idea)}
      onBlur={() => ctx.onHover?.(null)}
      onClick={act}
      onKeyDown={(e: KeyboardEvent<SVGGElement>) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          act();
        }
      }}
    >
      <rect x={bounds.x} y={bounds.y} width={bounds.w} height={bounds.h} fill="transparent" />
      {children}
      {selected &&
        (node.shape === "diamond" ? (
          <path d={diamondRing(node.cx, node.cy, PAD + 8)} fill="none" stroke={IDEA_COLOR[idea]} strokeWidth={5} strokeLinejoin="round" />
        ) : (
          <rect x={bounds.x - 6} y={bounds.y - 6} width={bounds.w + 12} height={bounds.h + 12} rx={56} fill="none" stroke={IDEA_COLOR[idea]} strokeWidth={5} />
        ))}
    </g>
  );
}

function Step({ node }: { node: Extract<Node, { shape: "pill" }> }) {
  const { uid, rings } = useContext(DiagramCtx);
  const { x, y, w, h, kind, lines } = node;
  const fill = kind === "dark" ? INK : `url(#${uid}-${kind})`;
  return (
    <Hit node={node} bounds={{ x: x - PAD, y: y - PAD, w: w + 2 * PAD, h: h + 2 * PAD }}>
      <g className="sdd-pop">
        <g filter={`url(#${uid}-glass)`} opacity={0.62} fill={glassFill(kind)}>
          <rect x={x - PAD} y={y - PAD} width={w + 2 * PAD} height={h + 2 * PAD} rx={26 + PAD * 0.8} />
        </g>
        <rect x={x} y={y} width={w} height={h} rx={26} fill={fill} filter={`url(#${uid}-lift)`} />
        <rect
          ref={(el) => {
            rings.current[node.name] = el;
          }}
          x={x + 5}
          y={y + 5}
          width={w - 10}
          height={h - 10}
          rx={21}
          fill="none"
          stroke="#fff"
          strokeWidth={4}
          style={{ opacity: 0, transition: "opacity .25s" }}
        />
        <Label lines={lines} x={x + w / 2} y={y + h / 2} />
      </g>
    </Hit>
  );
}

function Decision({ node }: { node: Extract<Node, { shape: "diamond" }> }) {
  const { uid, rings } = useContext(DiagramCtx);
  const { cx, cy, kind } = node;
  const fill = kind === "dark" ? INK : `url(#${uid}-${kind})`;
  // the frame is the diamond pushed out by PAD, with its corners rounded (a fat round-joined stroke on a smaller diamond)
  const r = 14;
  const k = PAD - r;
  const len = Math.hypot(DIA_A, DIA_B);
  const a = DIA_A + (k * len) / DIA_B;
  const b = DIA_B + (k * len) / DIA_A;
  const pts = (A: number, B: number) => `${cx},${cy - B} ${cx + A},${cy} ${cx},${cy + B} ${cx - A},${cy}`;
  const glass = glassFill(kind);
  return (
    <Hit node={node} bounds={{ x: cx - DIA_A - 44, y: cy - DIA_B - 24, w: 2 * (DIA_A + 44), h: 2 * (DIA_B + 24) }}>
      <g className="sdd-pop">
        <g filter={`url(#${uid}-glass)`} opacity={0.62}>
          <polygon points={pts(a, b)} fill={glass} stroke={glass} strokeWidth={2 * r} strokeLinejoin="round" />
        </g>
        <polygon points={pts(DIA_A, DIA_B)} fill={fill} stroke={fill} strokeWidth={8} strokeLinejoin="round" filter={`url(#${uid}-lift)`} />
        <polygon
          ref={(el) => {
            rings.current[node.name] = el;
          }}
          points={pts(DIA_A - 20, DIA_B - 10)}
          fill="none"
          stroke="#fff"
          strokeWidth={4}
          strokeLinejoin="round"
          style={{ opacity: 0, transition: "opacity .25s" }}
        />
        <Label lines={["Happy"]} x={cx} y={cy} />
      </g>
    </Hit>
  );
}

/** Arrows are drawn in two passes: the strokes and labels under the steps, the heads over them, so no head is ever hidden by a glass frame. */
const LayerCtx = createContext<"lines" | "heads">("lines");

function Head({ x, y, deg, color }: { x: number; y: number; deg: number; color: string }) {
  return <polygon transform={`translate(${x} ${y}) rotate(${deg})`} points="0,0 -26,-13 -26,13" fill={color} stroke={color} strokeWidth={3} strokeLinejoin="round" />;
}

/** A straight arrow from (x1, y1) with its tip at (x2, y2). */
function Arrow({ x1, y1, x2, y2, color = GRAY }: { x1: number; y1: number; x2: number; y2: number; color?: string }) {
  const deg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ex = x1 + ((x2 - x1) / len) * (len - 20);
  const ey = y1 + ((y2 - y1) / len) * (len - 20);
  const layer = useContext(LayerCtx);
  return layer === "lines" ? (
    <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={color} strokeWidth={5} strokeLinecap="round" />
  ) : (
    <Head x={x2} y={y2} deg={deg} color={color} />
  );
}

/** A curved arrow: the path ends where the head starts; the head's tip is at (tx, ty), pointing `deg`. */
function Curve({ d, tx, ty, deg, color = GRAY }: { d: string; tx: number; ty: number; deg: number; color?: string }) {
  const layer = useContext(LayerCtx);
  return layer === "lines" ? <path d={d} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" /> : <Head x={tx} y={ty} deg={deg} color={color} />;
}

function Tag({ x, y, text, anchor = "start" }: { x: number; y: number; text: string; anchor?: "start" | "middle" | "end" }) {
  if (useContext(LayerCtx) === "heads") return null;
  return (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" fontFamily={SANS} fontWeight={700} fontSize={26} fill="#4a4a50">
      {text}
    </text>
  );
}

/* ---------- the two flows ---------- */

function Arrows({ after, h2 }: { after: boolean; h2: number }) {
  return (
    <g>
      <Dim>
        <Arrow x1={P.x + P.w + M} y1={ROW} x2={R.x - M} y2={ROW} />
        <Arrow x1={R.x + R.w + M} y1={ROW} x2={H1 - FA} y2={ROW} />

        {/* the first "happy?" */}
        <Arrow x1={H1} y1={ROW - FB} x2={H1} y2={EDIT_Y + NH + M} color={LOOP} />
        <Tag x={H1 + 22} y={254} text="NO" />
        <Curve d={`M${E1.x - M} ${EDIT_Y + NH / 2} C 580 84 521 190 512 282`} tx={511} ty={ROW - NH / 2 - M} deg={90} color={LOOP} />

        {/* the second edit loops back to the design */}
        <Curve
          d={`M${RV.x - M} ${EDIT_Y + NH / 2} C 1350 84 1304 190 ${D.x + D.w / 2} 282`}
          tx={D.x + D.w / 2}
          ty={ROW - NH / 2 - M}
          deg={90}
          color={LOOP}
        />
        {[0, 1, 2].map((i) => (
          <Arrow key={i} x1={colCx} y1={COL_Y[i] + COL_H + M} x2={colCx} y2={COL_Y[i + 1] - M} />
        ))}
      </Dim>

      {after ? (
        <>
          <Dim idea="compiler">
            <Arrow x1={H1} y1={ROW + FB} x2={H1} y2={LOW_Y - M} />
            <Tag x={H1 + 22} y={540} text="YES" />
          </Dim>
          <Dim idea="gating">
            <Arrow x1={E1.x + E1.w + M} y1={LOW_Y + 68} x2={D.x - M} y2={LOW_Y + 68} />
            <Arrow x1={D.x + D.w / 2} y1={LOW_Y - M} x2={D.x + D.w / 2} y2={ROW + NH / 2 + M} />
            <Arrow x1={D.x + D.w + M} y1={ROW} x2={RV.x - M} y2={ROW} />
            <Arrow x1={RV.x + RV.w + M} y1={ROW} x2={h2 - FA} y2={ROW} />
            <Curve d={`M${h2} ${ROW - FB + 6} C ${h2 - 6} 190 1960 96 ${RV.x + RV.w + M + 16} 90`} tx={RV.x + RV.w + M} ty={EDIT_Y + NH / 2} deg={180} color={LOOP} />
            <Tag x={h2 + 20} y={196} text="NO" />
            <Curve d={`M${h2 + FA + 8} ${ROW} C ${h2 + FA + 70} ${ROW} 2296 230 2306 132`} tx={2318} ty={92} deg={-70} />
            <Tag x={2246} y={262} text="YES" anchor="end" />
          </Dim>
        </>
      ) : (
        <Dim>
          <Arrow x1={H1 + FA} y1={ROW} x2={D.x - M} y2={ROW} />
          <Tag x={(H1 + FA + D.x - M) / 2} y={ROW - 34} text="YES" anchor="middle" />
          <Arrow x1={D.x + D.w + M} y1={ROW} x2={h2 - FA} y2={ROW} />
          <Arrow x1={h2} y1={ROW - FB} x2={h2} y2={EDIT_Y + NH + M} color={LOOP} />
          <Tag x={h2 + 22} y={254} text="NO" />
          <Curve d={`M${h2 + FA + 8} ${ROW} C 2060 ${ROW} 2220 250 2306 132`} tx={2318} ty={92} deg={-70} />
          <Tag x={2200} y={342} text="YES" anchor="middle" />
        </Dim>
      )}
    </g>
  );
}


export type PulseState = { active: boolean; run: number; reduced: boolean };

export function SddDiagram({
  variant,
  uid,
  focus = null,
  selected = null,
  interactive = false,
  onHover,
  onSelect,
  pulse,
}: {
  variant: "before" | "after";
  uid: string;
  /** The idea being traced: everything that does not belong to it steps back. */
  focus?: IdeaId | null;
  selected?: StepId | null;
  interactive?: boolean;
  onHover?: (idea: IdeaId | null) => void;
  onSelect?: (step: StepId) => void;
  /** The pulse runs while `active`, and starts again whenever `run` changes. */
  pulse?: PulseState;
}) {
  const after = variant === "after";
  const h2 = after ? H2_AFTER : H2_BEFORE;
  const nodes = useMemo(() => nodesFor(after), [after]);
  const route = useMemo(() => pulsePath(after), [after]);
  const rings = useRef<Record<string, SVGElement | null>>({});
  const routeRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGGElement>(null);

  // the pulse: a dot that travels the route behind the steps, lighting each one as it passes
  const active = !!pulse?.active;
  const run = pulse?.run ?? 0;
  const reduced = !!pulse?.reduced;
  useEffect(() => {
    const trail = routeRef.current; // only measured, never drawn
    const dot = dotRef.current;
    if (!trail || !dot) return;
    const clearRings = () => Object.values(rings.current).forEach((el) => el && (el.style.opacity = "0"));
    const hide = () => {
      dot.style.transition = "none";
      dot.style.opacity = "0";
      clearRings();
    };
    if (!active || run === 0 || reduced) {
      hide();
      return;
    }
    const total = trail.getTotalLength();
    const duration = Math.min(9000, Math.max(4500, total / 0.55));
    dot.style.transition = "opacity .2s";
    dot.style.opacity = "1";
    const lit = new Map<string, boolean>();
    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const e = 0.5 * p + 0.5 * (p * p * (3 - 2 * p));
      const pt = trail.getPointAtLength(total * e);
      dot.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
      let color = INK;
      for (const n of nodes) {
        const c = centreOf(n);
        const dx = Math.abs(pt.x - c.cx);
        const dy = Math.abs(pt.y - c.cy);
        const inside = n.shape === "pill" ? dx <= n.w / 2 + 6 && dy <= n.h / 2 + 6 : dx / (DIA_A + 10) + dy / (DIA_B + 10) <= 1;
        if (inside) color = n.kind === "red" ? IDEA_RED : n.kind === "violet" ? IDEA_VIOLET : color;
        if (lit.get(n.name) !== inside) {
          lit.set(n.name, inside);
          const el = rings.current[n.name];
          if (el) el.style.opacity = inside ? "1" : "0";
        }
      }
      dot.style.setProperty("--sdd-dot", color);
      if (p < 1) raf = requestAnimationFrame(frame);
      else {
        clearRings();
        dot.style.transition = "opacity .4s";
        dot.style.opacity = "0";
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      hide();
    };
  }, [active, run, reduced, nodes]);

  const ctx: Ctx = { uid, focus, selected, interactive, onHover, onSelect, rings };

  return (
    <DiagramCtx.Provider value={ctx}>
      <div className="relative w-full" style={{ lineHeight: 0 }}>
        {/* bottom: the arrow strokes, and the pulse dot, so it passes behind every step */}
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden className="block" style={{ width: "100%", height: "auto", pointerEvents: "none" }}>
          <LayerCtx.Provider value="lines">
            <Arrows after={after} h2={h2} />
          </LayerCtx.Provider>
          <path ref={routeRef} d={route} fill="none" stroke="none" />
          <g ref={dotRef} style={{ opacity: 0 }}>
            <circle r={30} style={{ fill: "var(--sdd-dot, #1f1f22)", opacity: 0.2 }} />
            <circle r={13} stroke="#fff" strokeWidth={4} style={{ fill: "var(--sdd-dot, #1f1f22)" }} />
          </g>
        </svg>

        {/* middle: the steps in their glass frames */}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="group"
          aria-label={after ? "Spec-driven flow with the context compiler and assumption gating added" : "Standard spec-driven development lifecycle"}
          className="absolute"
          style={{ left: 0, top: 0, width: "100%", height: "100%" }}
        >
          <defs>
            <linearGradient id={`${uid}-red`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff6a58" />
              <stop offset="1" stopColor="#d92d20" />
            </linearGradient>
            <linearGradient id={`${uid}-violet`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#a86bff" />
              <stop offset="1" stopColor="#7b30e8" />
            </linearGradient>
            {/* the soft edge shadow of the glass frame, drawn only outside the frame so it does not muddy the glass */}
            <filter id={`${uid}-glass`} x="-30%" y="-40%" width="160%" height="180%">
              <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="b" />
              <feComposite in="b" in2="SourceAlpha" operator="out" result="outer" />
              <feColorMatrix in="outer" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0" result="sh" />
              <feMerge>
                <feMergeNode in="sh" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id={`${uid}-lift`} x="-20%" y="-20%" width="140%" height="150%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity="0.26" />
            </filter>
          </defs>

          {nodes.map((n) => (n.shape === "pill" ? <Step key={n.name} node={n} /> : <Decision key={n.name} node={n} />))}
        </svg>

        {/* top: the arrowheads, so a glass frame never covers one */}
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden className="absolute" style={{ left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
          <LayerCtx.Provider value="heads">
            <Arrows after={after} h2={h2} />
          </LayerCtx.Provider>
        </svg>
      </div>
    </DiagramCtx.Provider>
  );
}
