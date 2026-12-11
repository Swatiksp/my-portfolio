import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BlurWords } from "./BlurReveal";

/* ───────────── Ideas we developed: three cards ─────────────
   Each card is one idea: its name and a line about it on a pale top, a small white piece of the interface floating over
   a soft glow, and a line about how it helps. The glow takes its colours from the Prism hero (deep teal, the glassy blue
   ribbon, pale mist). The pieces of interface follow the real screens in "See it in use" (the green app bar, the dotted
   canvas with its Sources and Comments columns, pink highlights with numbered badges, the report cards with priority and
   status pills), simplified to card scale. They are drawn here as real UI so they stay crisp, and each one loops a short
   animation that shows the idea at work. Reduced motion shows the finished state instead.
   Colours are fixed on purpose: a card is its own small object and reads the same on any page theme. */

const SANS = "'Roboto', sans-serif";
const SERIF = "'Newsreader', 'Iowan Old Style', Georgia, serif";

// hero palette (the card itself)
const DEEP = "#01282c";
const TEAL = "#054345";
const BLUE = "#124871";
const MIST = "#b2bec7";

// the product's own palette (inside the panels), sampled from the real screens
const GREEN = "#1a7361";
const GREEN_D = "#135846";
const GREEN_T = "#e3f1ed";
const ICON = "#cfe9df";
const INK = "#1c2a2b";
const MUTED = "#5d6f6c";
const LINE = "#dde5e4";
const BAR = "#e3e9e8";
const BAR_D = "#c3cecd";
const PINK = "rgba(238,140,130,0.42)";
const PINK_B = "rgba(205,95,88,0.5)";
const PINK_TXT = "rgba(140,60,54,0.5)";
const RED = "#923729";
const RED_T = "#fbe4e1";
const HL_G = "rgba(26,115,97,0.34)";

const CARD_W = 320;
const CARD_H = 484;
const PANEL_W = 272;
const PANEL_H = 240;
const BAR_H = 18; // the green app bar across the top of every panel

/* ───────────── Animation timelines ─────────────
   Each loop is written as a list of [seconds, css] steps and turned into @keyframes. A track starts hidden or at rest, does
   its move at the time given, holds, fades out near the end of the loop and waits for the loop to start over, so every
   loop restarts cleanly. The base styles of the elements are the finished state: that is what reduced motion shows. */

type Step = [number, string];
const keyframes: string[] = [];
const rules: string[] = [];
const EASE = "cubic-bezier(.45,0,.2,1)";

function def(name: string, total: number, steps: Step[], extra = ""): string {
  const id = `ia-${name}`;
  const body = steps.map(([t, css]) => `${+((t / total) * 100).toFixed(3)}%{${css}}`).join("");
  keyframes.push(`@keyframes ${id}{${body}}`);
  rules.push(`.${id}{animation:${id} ${total}s ${EASE} infinite${extra ? "," + extra : ""}}`);
  return `ia ${id}`;
}
// a bar that sweeps in from its left edge
const reveal = (n: string, T: number, a: number, d: number, out: number) =>
  def(n, T, [[0, "transform:scaleX(0);opacity:0"], [a, "transform:scaleX(0);opacity:1"], [a + d, "transform:scaleX(1);opacity:1"], [out, "transform:scaleX(1);opacity:1"], [out + 0.5, "transform:scaleX(1);opacity:0"], [T, "transform:scaleX(1);opacity:0"]]);
// something that pops in
const pop = (n: string, T: number, a: number, out: number) =>
  def(n, T, [[0, "transform:scale(0);opacity:0"], [a, "transform:scale(0);opacity:0"], [a + 0.3, "transform:scale(1.25);opacity:1"], [a + 0.6, "transform:scale(1);opacity:1"], [out, "transform:scale(1);opacity:1"], [out + 0.5, "transform:scale(1);opacity:0"], [T, "transform:scale(1);opacity:0"]]);
// something that fades in
const show = (n: string, T: number, a: number, out: number, extra = "") =>
  def(n, T, [[0, "opacity:0"], [a, "opacity:0"], [a + 0.4, "opacity:1"], [out, "opacity:1"], [out + 0.5, "opacity:0"], [T, "opacity:0"]], extra);
// something that rises into place
const rise = (n: string, T: number, a: number, out: number) =>
  def(n, T, [[0, "opacity:0;transform:translateY(7px)"], [a, "opacity:0;transform:translateY(7px)"], [a + 0.5, "opacity:1;transform:translateY(0)"], [out, "opacity:1;transform:translateY(0)"], [out + 0.5, "opacity:0;transform:translateY(0)"], [T, "opacity:0;transform:translateY(0)"]]);
// a line that draws itself (the path has pathLength=1)
const draw = (n: string, T: number, a: number, d: number, out: number) =>
  def(n, T, [[0, "stroke-dashoffset:1;opacity:0"], [a - 0.02, "stroke-dashoffset:1;opacity:0"], [a, "stroke-dashoffset:1;opacity:1"], [a + d, "stroke-dashoffset:0;opacity:1"], [out, "stroke-dashoffset:0;opacity:1"], [out + 0.5, "stroke-dashoffset:0;opacity:0"], [T, "stroke-dashoffset:0;opacity:0"]]);

// Canvas (10s): the highlighted passage is found in the report, joined to its source and its comment, then the whole canvas pans
const CT = 10;
const COUT = 9.2;
const C = {
  ring: show("c-ring", CT, 0.2, COUT),
  hl: [reveal("c-hl0", CT, 0.5, 0.7, COUT), reveal("c-hl1", CT, 0.75, 0.7, COUT), reveal("c-hl2", CT, 1.0, 0.7, COUT)],
  badge: pop("c-badge", CT, 1.7, COUT),
  link: show("c-link", CT, 2.0, COUT, "ia-flow 0.9s linear infinite"),
  chip: pop("c-chip", CT, 2.5, COUT),
  pan: def("c-pan", CT, [[0, "transform:translate(0,0)"], [3.4, "transform:translate(0,0)"], [5.2, "transform:translate(-8px,-44px)"], [7.4, "transform:translate(-8px,-44px)"], [9.0, "transform:translate(0,0)"], [CT, "transform:translate(0,0)"]]),
  grab: def("c-grab", CT, [[0, "transform:scale(1)"], [3.0, "transform:scale(1)"], [3.35, "transform:scale(1.22)"], [5.4, "transform:scale(1.22)"], [5.75, "transform:scale(1)"], [7.1, "transform:scale(1)"], [7.45, "transform:scale(1.22)"], [9.1, "transform:scale(1.22)"], [9.45, "transform:scale(1)"], [CT, "transform:scale(1)"]]),
};

// Flag to source (8s): a sentence is flagged, and arrows reach the source and the policy behind it
const FT = 8;
const FOUT = 7.2;
const F = {
  hl: [reveal("f-hl0", FT, 0.4, 0.6, FOUT), reveal("f-hl1", FT, 0.6, 0.6, FOUT), reveal("f-hl2", FT, 0.8, 0.5, FOUT)],
  badge: pop("f-badge", FT, 1.3, FOUT),
  chip: rise("f-chip", FT, 1.8, FOUT),
  a1: draw("f-a1", FT, 2.3, 0.7, FOUT),
  h1: show("f-h1", FT, 2.85, FOUT),
  r1: show("f-r1", FT, 3.0, FOUT),
  p1: reveal("f-p1", FT, 3.1, 0.5, FOUT),
  a2: draw("f-a2", FT, 3.7, 0.7, FOUT),
  h2: show("f-h2", FT, 4.25, FOUT),
  r2: show("f-r2", FT, 4.4, FOUT),
  p2: reveal("f-p2", FT, 4.5, 0.5, FOUT),
};

// Queue (9s): a pointer taps the sort control and the list reorders, so the report due soonest comes to the top
const QT = 9;
const Q = {
  cursor: def("q-cursor", QT, [[0, "transform:translate(-34px,118px);opacity:0"], [0.6, "transform:translate(-34px,118px);opacity:0"], [0.9, "transform:translate(-34px,118px);opacity:1"], [1.9, "transform:translate(0,0);opacity:1"], [3.4, "transform:translate(0,0);opacity:1"], [3.9, "transform:translate(10px,22px);opacity:0"], [QT, "transform:translate(10px,22px);opacity:0"]]),
  sort: show("q-sort", QT, 2.0, 7.4),
  rowA: def("q-rowA", QT, [[0, "transform:translateY(104px)"], [2.2, "transform:translateY(104px)"], [3.3, "transform:translateY(0)"], [7.4, "transform:translateY(0)"], [8.5, "transform:translateY(104px)"], [QT, "transform:translateY(104px)"]]),
  rowB: def("q-rowB", QT, [[0, "transform:translateY(-52px)"], [2.2, "transform:translateY(-52px)"], [3.3, "transform:translateY(0)"], [7.4, "transform:translateY(0)"], [8.5, "transform:translateY(-52px)"], [QT, "transform:translateY(-52px)"]]),
  rowC: def("q-rowC", QT, [[0, "transform:translateY(-52px)"], [2.2, "transform:translateY(-52px)"], [3.3, "transform:translateY(0)"], [7.4, "transform:translateY(0)"], [8.5, "transform:translateY(-52px)"], [QT, "transform:translateY(-52px)"]]),
  urgent: show("q-urgent", QT, 3.3, 7.4),
};

// Policy search (11s): the Policy search button is tapped, two tags are picked, the list narrows to the policies that apply,
// one is added to the report, and it lands on the canvas beside the report as a card of its own
const PT = 11;
const P = {
  press: def("p-press", PT, [[0, "transform:scale(1)"], [0.5, "transform:scale(1)"], [0.7, "transform:scale(1.2)"], [1.0, "transform:scale(1)"], [PT, "transform:scale(1)"]]),
  modal: def("p-modal", PT, [[0, "opacity:0;transform:translateY(10px) scale(.96)"], [1.0, "opacity:0;transform:translateY(10px) scale(.96)"], [1.6, "opacity:1;transform:none"], [6.0, "opacity:1;transform:none"], [6.7, "opacity:0;transform:translateY(-4px) scale(.97)"], [PT, "opacity:0;transform:translateY(-4px) scale(.97)"]]),
  cursor: def("p-cursor", PT, [[0, "transform:translate(19px,84px);opacity:0"], [1.5, "transform:translate(19px,84px);opacity:0"], [1.8, "transform:translate(19px,84px);opacity:1"], [2.5, "transform:translate(-178px,-56px);opacity:1"], [3.3, "transform:translate(-85px,-40px);opacity:1"], [4.2, "transform:translate(-85px,-40px);opacity:1"], [5.0, "transform:translate(0,0);opacity:1"], [6.0, "transform:translate(0,0);opacity:1"], [6.5, "transform:translate(6px,10px);opacity:0"], [PT, "transform:translate(6px,10px);opacity:0"]]),
  tag1: show("p-tag1", PT, 2.45, 6.2),
  tag2: show("p-tag2", PT, 3.25, 6.2),
  all: def("p-all", PT, [[0, "opacity:1;transform:none"], [3.4, "opacity:1;transform:none"], [3.9, "opacity:0;transform:translateY(-6px)"], [PT, "opacity:0;transform:translateY(-6px)"]]),
  filtered: def("p-filtered", PT, [[0, "opacity:0;transform:translateY(8px)"], [3.5, "opacity:0;transform:translateY(8px)"], [4.1, "opacity:1;transform:none"], [PT, "opacity:1;transform:none"]]),
  added: show("p-added", PT, 5.05, 6.4),
  landed: def("p-landed", PT, [[0, "opacity:0;transform:translate(-30px,-8px) scale(.88)"], [6.3, "opacity:0;transform:translate(-30px,-8px) scale(.88)"], [7.1, "opacity:1;transform:translate(0,0) scale(1)"], [9.8, "opacity:1;transform:none"], [10.3, "opacity:0;transform:none"], [PT, "opacity:0;transform:none"]]),
};

const ANIM_CSS =
  keyframes.join("") +
  "@keyframes ia-flow{to{stroke-dashoffset:-12}}" +
  `@media (prefers-reduced-motion: no-preference){${rules.join("")}}` +
  // a card that is off screen waits
  `.ideas-card[data-play="0"] .ia{animation-play-state:paused !important}`;

/* ───────────── Small pieces ───────────── */

/** A line of placeholder text. */
function Bar({ w, h = 3, color = BAR, style }: { w: number | string; h?: number; color?: string; style?: CSSProperties }) {
  return <span style={{ display: "block", width: w, height: h, borderRadius: 2, background: color, flex: "none", ...style }} />;
}

/** Positions a child inside a panel's stage. */
function At({ x, y, w, h, children, style, className }: { x: number; y: number; w?: number; h?: number; children?: ReactNode; style?: CSSProperties; className?: string }) {
  return (
    <div className={className} style={{ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", ...style }}>
      {children}
    </div>
  );
}

// block, so the text sits exactly where its box is (an inline span would sit inside the page's much taller line box)
const text = (size: number, weight = 500, color = INK): CSSProperties => ({ display: "block", fontFamily: SANS, fontSize: size, fontWeight: weight, color, lineHeight: `${Math.round(size * 1.25)}px`, whiteSpace: "nowrap" });
const surface: CSSProperties = { background: "#fff", border: `1px solid ${LINE}`, borderRadius: 3 };

/** The green bar across the top of the product's screens: the same in every visual (no logo), a white field and three round buttons.
 *  `pressClass` lets a card animate the field. */
function AppBar({ pressClass }: { pressClass?: string }) {
  return (
    <At x={0} y={0} w={PANEL_W} h={BAR_H} style={{ background: GREEN }}>
      <At x={10} y={4} w={84} h={10} className={pressClass} style={{ background: "#fff", borderRadius: 3 }}>
        <At x={6} y={3.5}><Bar w={50} h={3} color={GREEN} style={{ opacity: 0.7 }} /></At>
      </At>
      <At x={PANEL_W - 10 - 42} y={4} style={{ display: "flex", gap: 6 }}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ width: 10, height: 10, borderRadius: 5, background: "rgba(255,255,255,0.16)", border: "1px solid rgba(255,255,255,0.7)", boxSizing: "border-box" }} />
        ))}
      </At>
    </At>
  );
}

function DocIcon({ size = 9 }: { size?: number }) {
  return (
    <span style={{ display: "block", width: size, height: size + 2, borderRadius: 2, background: ICON, border: `1px solid ${GREEN}`, boxSizing: "border-box", position: "relative", flex: "none" }}>
      <span style={{ position: "absolute", left: 1.5, right: 1.5, top: 3, height: 1, background: GREEN }} />
      <span style={{ position: "absolute", left: 1.5, right: 2.5, top: 5.5, height: 1, background: GREEN }} />
    </span>
  );
}

/** A numbered badge like the ones on highlighted passages. */
function Badge({ n, className, style }: { n: number; className?: string; style?: CSSProperties }) {
  return (
    <span className={className} style={{ position: "absolute", width: 10, height: 10, borderRadius: 5, background: GREEN, color: "#fff", fontFamily: SANS, fontWeight: 700, fontSize: 6.5, lineHeight: "10px", textAlign: "center", boxShadow: "0 0 0 1.5px #fff", ...style }}>
      {n}
    </span>
  );
}

/** A highlighted line of a report: the pink band, with the line of text darkened inside it. It sweeps in from the left. */
function HlLine({ x, y, w, cls }: { x: number; y: number; w: number; cls: string }) {
  return (
    <At x={x} y={y} w={w} h={6} className={cls} style={{ background: PINK, border: `0.75px solid ${PINK_B}`, borderRadius: 1, transformOrigin: "left center" }}>
      <At x={2.5} y={1.2}><Bar w={w - 8} h={2} color={PINK_TXT} /></At>
    </At>
  );
}

/** A report page as the product shows it: a cream edge, the tier line, a title and a paragraph of text. */
function ReportPage({ w, h, children }: { w: number; h: number; children?: ReactNode }) {
  return (
    <At x={0} y={0} w={w} h={h} style={{ ...surface, boxShadow: "0 1px 3px rgba(28,42,43,0.08)", overflow: "hidden" }}>
      <At x={0} y={0} w={3} h={h} style={{ background: "#ece8d6" }} />
      <At x={10} y={10}><Bar w={42} h={2.5} /></At>
      <At x={10} y={16}><Bar w={24} h={2} /></At>
      <At x={10} y={26}><Bar w={w - 36} h={4.5} color={BAR_D} /></At>
      <At x={10} y={34}><Bar w={(w - 36) * 0.7} h={4.5} color={BAR_D} /></At>
      <At x={10} y={46}><Bar w={w - 24} h={2.5} /></At>
      {children}
    </At>
  );
}

/* ───────────── Canvas ───────────── */

function CanvasArt() {
  // lines of body text, away from the highlighted passage
  const body = (ys: number[]) => ys.map((y, i) => <At key={y} x={10} y={y}><Bar w={[84, 76, 84, 62, 80, 84, 70, 84, 58, 80, 84, 66, 84, 74, 80, 60, 84, 72][i % 18]} h={2.5} /></At>);
  const above = [56, 62, 68];
  const below = [98, 104, 110, 116, 122, 128, 140, 146, 152, 158, 164, 170, 176, 182, 188, 194, 200, 206, 212, 218, 224, 230, 236, 242, 248];
  return (
    <At x={0} y={BAR_H} w={PANEL_W} h={PANEL_H - BAR_H} style={{ overflow: "hidden", background: "#f4f5f4" }}>
      {/* the canvas itself: a dotted surface that pans */}
      <div className={C.pan} style={{ position: "absolute", left: -60, top: -30, width: 480, height: 400, backgroundImage: "radial-gradient(circle, #cdd5d4 1px, transparent 1.3px)", backgroundSize: "10px 10px" }}>
        <div style={{ position: "absolute", left: 60, top: 30, width: 0, height: 0 }}>
          {/* sources */}
          <At x={10} y={8} w={66} h={290} style={{ ...surface, borderLeft: `2px solid ${GREEN}` }}>
            <At x={7} y={7}><span style={text(8, 600)}>Sources</span></At>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
              <At key={k} x={6} y={24 + k * 34} w={54} h={28} style={{ ...surface, borderRadius: 2 }}>
                <At x={4} y={8}><DocIcon /></At>
                <At x={17} y={7}><Bar w={32} h={2.5} color={BAR_D} /></At>
                <At x={17} y={13}><Bar w={24} h={2.5} color={BAR_D} /></At>
                <At x={17} y={19}><Bar w={18} h={2} /></At>
              </At>
            ))}
          </At>
          {/* the source that matches the highlighted passage */}
          <At x={14.5} y={64.5} w={57} h={31} className={C.ring} style={{ border: `1.5px solid ${GREEN}`, borderRadius: 3, boxShadow: `0 0 0 2px ${GREEN_T}` }} />

          {/* the report */}
          <At x={88} y={6} w={100} h={296}>
            <ReportPage w={100} h={296}>
              {body(above)}
              <HlLine x={7} y={75} w={90} cls={C.hl[0]} />
              <HlLine x={7} y={82} w={90} cls={C.hl[1]} />
              <HlLine x={7} y={89} w={58} cls={C.hl[2]} />
              <Badge n={1} className={C.badge} style={{ left: 60, top: 87 }} />
              {body(below)}
            </ReportPage>
          </At>

          {/* comments */}
          <At x={198} y={6} w={68} h={296}>
            <At x={4} y={4}><span style={text(8, 600)}>Comments</span></At>
            <At x={2} y={18} w={64} h={13} style={{ ...surface, borderRadius: 2 }}>
              <At x={5} y={5}><Bar w={36} h={2.5} /></At>
            </At>
            <At x={2} y={36} w={64} h={13} style={{ ...surface, borderRadius: 2 }}>
              <At x={5} y={5}><Bar w={30} h={2.5} /></At>
            </At>
            <At x={2} y={54} w={64} h={104} style={{ ...surface, borderRadius: 3, borderLeft: `2px solid ${GREEN}` }}>
              <At x={5} y={5}><Bar w={40} h={3} color={BAR_D} /></At>
              <At x={5} y={14} w={52} h={13} className={C.chip} style={{ background: GREEN, borderRadius: 4, display: "flex", alignItems: "center", gap: 3, padding: "0 5px" }}>
                <svg width="7" height="7" viewBox="0 0 10 10" fill="#fff"><path d="M5 .5l1.4 3 3.1.4-2.3 2.2.6 3.1L5 7.7 2.2 9.2l.6-3.1L.5 3.9l3.1-.4z" /></svg>
                <span style={text(7, 600, "#fff")}>AI edit 1</span>
              </At>
              <At x={5} y={33} style={{ display: "flex", alignItems: "center", gap: 3 }}>
                <span style={text(7, 500, MUTED)}>Tiers</span>
                {[0, 1, 2].map((i) => <span key={i} style={{ width: 7, height: 7, borderRadius: 4, border: `1px solid ${BAR_D}`, boxSizing: "border-box" }} />)}
              </At>
              {[46, 52, 58, 64, 70].map((y, i) => <At key={y} x={5} y={y}><Bar w={[50, 44, 50, 38, 46][i]} h={2.5} /></At>)}
              <At x={5} y={80} w={24} h={10} style={{ border: `1px solid ${GREEN}`, borderRadius: 3, boxSizing: "border-box" }}>
                <At x={5} y={3}><Bar w={12} h={2} color={GREEN} style={{ opacity: 0.7 }} /></At>
              </At>
            </At>
            <At x={2} y={164} w={64} h={13} style={{ ...surface, borderRadius: 2 }}>
              <At x={5} y={5}><Bar w={34} h={2.5} /></At>
            </At>
            <At x={2} y={182} w={64} h={13} style={{ ...surface, borderRadius: 2 }}>
              <At x={5} y={5}><Bar w={40} h={2.5} /></At>
            </At>
          </At>

          {/* links between the matching passages */}
          <svg width="300" height="300" viewBox="0 0 300 300" fill="none" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", overflow: "visible" }}>
            <g className={C.link} stroke={GREEN} strokeWidth="1.3" strokeDasharray="3 3" strokeLinecap="round">
              <path d="M72 80C80 80 86 78 95 78" />
              <path d="M156 91C176 91 184 79 206 79" />
            </g>
            <g className={C.link} fill={GREEN}>
              <circle cx="95" cy="78" r="2" />
              <circle cx="206" cy="79" r="2" />
            </g>
          </svg>
        </div>
      </div>

      {/* the pan control stays where it is while the canvas moves */}
      <At x={236} y={186} w={26} h={26} className={C.grab} style={{ borderRadius: 13, background: "#fff", border: `1px solid ${LINE}`, boxShadow: "0 2px 6px rgba(28,42,43,0.16)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke={GREEN_D} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 1.5v13M1.5 8h13M8 1.5 6 3.5M8 1.5l2 2M8 14.5l-2-2M8 14.5l2-2M1.5 8l2-2M1.5 8l2 2M14.5 8l-2-2M14.5 8l-2 2" />
        </svg>
      </At>
    </At>
  );
}

/* ───────────── Flag to source ───────────── */

function FlagArt() {
  const refCard = (y: number, title: string, lines: string[], icon: ReactNode, ring: string, passage: string) => (
    <>
      <At x={0} y={y} w={110} h={84} style={{ ...surface, boxShadow: "0 1px 3px rgba(28,42,43,0.07)" }}>
        <At x={8} y={8} style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {icon}
          <span style={text(8, 600)}>{title}</span>
        </At>
        {lines.map((l, i) => (
          <At key={l} x={8} y={24 + i * 10}><span style={text(7.5, 500, INK)}>{l}</span></At>
        ))}
        <At x={8} y={50}><Bar w={52} h={2} /></At>
        <At x={8} y={58}><Bar w={90} h={2.5} /></At>
        <At x={8} y={65}><Bar w={84} h={2.5} /></At>
        <At x={7} y={71.5} w={96} h={6} className={passage} style={{ background: HL_G, borderRadius: 1, transformOrigin: "left center" }} />
      </At>
      <At x={-1} y={y - 1} w={112} h={86} className={ring} style={{ border: `1.5px solid ${GREEN}`, borderRadius: 4, boxShadow: `0 0 0 2px ${GREEN_T}`, pointerEvents: "none" }} />
    </>
  );
  const body = (ys: number[]) => ys.map((y, i) => <At key={y} x={10} y={y}><Bar w={[96, 84, 96, 70, 90, 96, 76, 96, 62][i % 9]} h={2.5} /></At>);
  return (
    <>
      <At x={10} y={26} w={252} h={206}>
        <At x={132} y={0} w={120} h={176}>
          <ReportPage w={120} h={176}>
            {body([56, 63, 70])}
            <HlLine x={7} y={79} w={106} cls={F.hl[0]} />
            <HlLine x={7} y={86} w={106} cls={F.hl[1]} />
            <HlLine x={7} y={93} w={68} cls={F.hl[2]} />
            <Badge n={1} className={F.badge} style={{ left: 70, top: 91 }} />
            {body([106, 113, 120, 127, 134, 146, 153, 160, 167])}
          </ReportPage>
        </At>
        {/* the flag that came with the sentence */}
        <At x={132} y={184} w={104} h={16} className={F.chip} style={{ background: GREEN, borderRadius: 4, display: "flex", alignItems: "center", gap: 4, padding: "0 7px" }}>
          <svg width="8" height="9" viewBox="0 0 10 11" fill="#fff"><path d="M1.5 10.5V.8" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" /><path d="M2 1.2h6.5L7 3.4l1.5 2.2H2z" /></svg>
          <span style={text(7.5, 600, "#fff")}>AI flagged edit 1</span>
        </At>

        {refCard(0, "Utilized source", ["S-400 Battery Repositioning", "at Tarla Bay"], <DocIcon size={8} />, F.r1, F.p1)}
        {refCard(92, "Policy", ["Source language issue", "AI flagged"], (
          <svg width="9" height="10" viewBox="0 0 10 11" fill={ICON} stroke={GREEN} strokeWidth="1"><path d="M5 .8 9 2.3v3.2c0 2.4-1.6 4.1-4 5-2.4-.9-4-2.6-4-5V2.3z" /></svg>
        ), F.r2, F.p2)}

        {/* arrows from the badge to the source and the policy behind the flag */}
        <svg width="252" height="206" viewBox="0 0 252 206" fill="none" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", overflow: "visible" }}>
          <g stroke={GREEN_D} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path className={F.a1} d="M201 96C166 96 144 42 113 42" pathLength={1} strokeDasharray="1 2" />
            <path className={F.a2} d="M201 96C166 96 144 134 113 134" pathLength={1} strokeDasharray="1 2" />
            <path className={F.h1} d="M117.5 38.5 113 42l4.5 3.5" />
            <path className={F.h2} d="M117.5 130.5 113 134l4.5 3.5" />
          </g>
        </svg>
      </At>
    </>
  );
}

/* ───────────── Queue ───────────── */

const PRIORITY = {
  High: { dot: "#c0392b", bg: RED_T, fg: RED },
  Medium: { dot: "#d19a1a", bg: "#f8efd6", fg: "#80600f" },
  Low: { dot: "#8a9b97", bg: "#edf1f0", fg: "#4a5b57" },
} as const;

type Report = { title: string; level: keyof typeof PRIORITY; status: string; due: string; urgent?: boolean; slot: number; cls?: string };

function ReportCard({ r }: { r: Report }) {
  const p = PRIORITY[r.level];
  return (
    <At x={0} y={46 + r.slot * 52} w={252} h={46} className={r.cls} style={{ ...surface, boxShadow: "0 1px 3px rgba(28,42,43,0.07)", zIndex: r.urgent ? 2 : 1 }}>
      <At x={8} y={7} h={12} style={{ display: "flex", alignItems: "center", gap: 3, padding: "0 6px 0 5px", borderRadius: 3, background: p.bg }}>
        <span style={{ width: 5, height: 5, borderRadius: 3, background: p.dot }} />
        <span style={text(7.5, 500, p.fg)}>{r.level} priority</span>
      </At>
      <At x={252 - 8 - 58} y={7} w={58} h={12} style={{ borderRadius: 3, background: "#eceeed", textAlign: "center" }}>
        <span style={{ ...text(7.5, 500, "#55625f"), lineHeight: "12px" }}>{r.status}</span>
      </At>
      <At x={8} y={22} w={236}><span style={{ ...text(9, 600), display: "block", overflow: "hidden", textOverflow: "ellipsis" }}>{r.title}</span></At>
      <At x={8} y={34}><span style={text(7.5, r.urgent ? 600 : 400, r.urgent ? RED : MUTED)}>{r.due}</span></At>
      <At x={252 - 8 - 33} y={33} style={{ display: "flex", gap: 3 }}>
        {[0, 1, 2].map((i) => <span key={i} style={{ width: 8, height: 8, borderRadius: 4, border: `1px solid ${BAR_D}`, boxSizing: "border-box" }} />)}
      </At>
    </At>
  );
}

function QueueArt() {
  const chip = (label: string, x: number, w: number) => (
    <At x={x} y={22} w={w} h={15} style={{ border: `1px solid ${LINE}`, borderRadius: 4, background: "#fff", textAlign: "center" }}>
      <span style={{ ...text(7.5, 500), lineHeight: "13px" }}>{label}</span>
    </At>
  );
  const reports: Report[] = [
    { title: "Denial of Internet Service in Zendia", level: "Medium", status: "In progress", due: "Due Oct 1 · 4:00 pm", slot: 1, cls: Q.rowB },
    { title: "Zendian Missile Launch Incident", level: "Low", status: "In progress", due: "Due Oct 15 · 11:00 am", slot: 2, cls: Q.rowC },
    { title: "Operational Report for the Navy", level: "High", status: "Waiting review", due: "Due in 2 hours", urgent: true, slot: 0, cls: Q.rowA },
    { title: "Status of Trade Negotiations", level: "Low", status: "Completed", due: "Due Nov 3 · 9:00 am", slot: 3 },
  ];
  return (
    <At x={10} y={26} w={252} h={206} style={{ overflow: "hidden" }}>
      <At x={0} y={0}><span style={text(11, 700)}>Report Queue</span></At>
      <At x={152} y={0} w={100} h={16} style={{ border: `1px solid ${LINE}`, borderRadius: 4, background: "#fff", textAlign: "center" }}>
        <span style={{ ...text(7.5, 500), lineHeight: "14px" }}>Sort: Due soonest</span>
      </At>
      {/* the sort control, once it has been tapped */}
      <At x={152} y={0} w={100} h={16} className={Q.sort} style={{ borderRadius: 4, background: GREEN, textAlign: "center" }}>
        <span style={{ ...text(7.5, 600, "#fff"), lineHeight: "16px" }}>Sort: Due soonest</span>
      </At>

      <At x={0} y={26}><span style={text(7.5, 500, MUTED)}>Priority</span></At>
      {chip("High", 32, 28)}
      {chip("Medium", 64, 40)}
      {chip("Low", 108, 26)}

      {reports.map((r) => (
        <ReportCard key={r.title} r={r} />
      ))}
      {/* the most urgent report, marked once it reaches the top */}
      <At x={-1} y={45} w={254} h={48} className={Q.urgent} style={{ border: `1.5px solid ${PINK_B}`, borderRadius: 4, zIndex: 3, pointerEvents: "none" }} />

      {/* the pointer that taps the sort control */}
      <svg className={Q.cursor} width="12" height="15" viewBox="0 0 12 15" style={{ position: "absolute", left: 226, top: 8, zIndex: 4, filter: "drop-shadow(0 1px 1.5px rgba(0,0,0,0.3))" }}>
        <path d="M1 1v11l3-2.6 2 4.4 2-.9-2-4.3 4-.3z" fill="#111" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
      </svg>
    </At>
  );
}

/* ───────────── Policy search ───────────── */

const CREAM = "#faf7f0";
const CREAM_LINE = "#e6dfcf";
const LILAC = "#e9e1f4";
const LILAC_D = "#6b4fa3";

// tag chips on the search screen: [label, x, y, width]; the two that get picked are drawn again, selected, on top
const TAGS: [string, number, number, number][] = [
  ["Sourcing", 12, 44, 38],
  ["Bias", 54, 44, 24],
  ["Objectivity", 82, 44, 44],
  ["Dissemination", 130, 44, 56],
  ["Confidence language", 12, 60, 76],
  ["Source protection", 92, 60, 64],
  ["+3 more", 160, 60, 32],
];

function TagChip({ t, selected = false, className }: { t: (typeof TAGS)[number]; selected?: boolean; className?: string }) {
  const [label, x, y, w] = t;
  return (
    <At x={x} y={y} w={w} h={12} className={className} style={{ borderRadius: 4, textAlign: "center", border: `1px solid ${selected ? GREEN : CREAM_LINE}`, background: selected ? GREEN_T : "#fff" }}>
      <span style={{ ...text(6.5, 500, selected ? GREEN_D : INK), lineHeight: "10px" }}>{label}</span>
    </At>
  );
}

/** One policy in the results: its length, an Add to report button, its name and a few lines about it. */
function PolicyRow({ y, pages, title, added = false }: { y: number; pages: string; title: string; added?: boolean }) {
  return (
    <At x={0} y={y} w={232} h={46} style={{ ...surface, borderRadius: 3 }}>
      <At x={8} y={7} h={11} style={{ padding: "0 6px", borderRadius: 3, background: "#efece4" }}>
        <span style={{ ...text(6.5, 500, "#5b5a52"), lineHeight: "11px" }}>{pages}</span>
      </At>
      <At x={170} y={6} w={54} h={12} style={{ border: `1px solid ${GREEN}`, borderRadius: 3, textAlign: "center" }}>
        <span style={{ ...text(6.5, 600, GREEN_D), lineHeight: "10px" }}>Add to report +</span>
      </At>
      {added && (
        <At x={170} y={6} w={54} h={12} className={P.added} style={{ background: GREEN, borderRadius: 3, textAlign: "center" }}>
          <span style={{ ...text(6.5, 600, "#fff"), lineHeight: "12px" }}>Added</span>
        </At>
      )}
      <At x={8} y={22}><span style={text(8.5, 700)}>{title}</span></At>
      <At x={8} y={36}><Bar w={196} h={2.5} /></At>
      <At x={8} y={41}><Bar w={140} h={2.5} /></At>
    </At>
  );
}

function PolicyArt() {
  return (
    <At x={0} y={BAR_H} w={PANEL_W} h={PANEL_H - BAR_H} style={{ overflow: "hidden", background: "#f4f5f4", backgroundImage: "radial-gradient(circle, #cdd5d4 1px, transparent 1.3px)", backgroundSize: "10px 10px" }}>
      {/* the canvas behind: the report, a source, and (once added) the policy */}
      <At x={14} y={10} w={118} h={230}>
        <ReportPage w={118} h={230}>
          {[58, 65, 72, 79, 86, 93, 100, 107, 114, 121, 128, 135, 142, 149, 156, 163].map((y, i) => (
            <At key={y} x={10} y={y}><Bar w={[92, 80, 92, 66, 88, 92, 74, 92, 60, 86, 92, 70, 92, 78, 84, 56][i]} h={2.5} /></At>
          ))}
        </ReportPage>
      </At>
      <At x={142} y={12} w={118} h={54} style={{ background: "#e3f2ee", border: "1px solid #9ccfc2", borderRadius: 2 }}>
        <At x={7} y={7} w={104} h={26} style={{ background: "#fff", borderRadius: 1, border: "1px solid #cfe6df" }}>
          <At x={5} y={6}><Bar w={90} h={2.5} /></At>
          <At x={5} y={12}><Bar w={80} h={2.5} /></At>
          <At x={5} y={18}><Bar w={60} h={2.5} /></At>
        </At>
        <At x={7} y={38}><span style={text(7, 700)}>Tarla Bay Security Posture</span></At>
      </At>
      <At x={142} y={74} w={118} h={70} className={P.landed} style={{ background: LILAC, border: "1px solid #cfc2e6", borderLeft: `3px solid ${LILAC_D}`, borderRadius: 2, boxShadow: "0 3px 8px rgba(60,40,100,0.18)" }}>
        <At x={7} y={7} w={104} h={34} style={{ background: "#fff", borderRadius: 1, border: "1px solid #ddd3ee" }}>
          <At x={5} y={7}><Bar w={90} h={2.5} /></At>
          <At x={5} y={13}><Bar w={80} h={2.5} /></At>
          <At x={5} y={19}><Bar w={86} h={2.5} /></At>
          <At x={5} y={25}><Bar w={50} h={2.5} /></At>
        </At>
        <At x={7} y={47}><span style={text(7, 700)}>ICD 206: Sourcing Standards</span></At>
        <At x={7} y={57}><Bar w={26} h={2} /></At>
      </At>

      {/* the search screen */}
      <At x={8} y={6} w={256} h={210} className={P.modal} style={{ background: CREAM, border: `1px solid ${CREAM_LINE}`, borderRadius: 4, boxShadow: "0 8px 22px rgba(28,42,43,0.28)", overflow: "hidden" }}>
        <At x={0} y={0} w={3} h={210} style={{ background: GREEN }} />
        <At x={12} y={8}><span style={text(9, 700)}>AI Policy Search Engine</span></At>
        <At x={216} y={9}><span style={text(7, 500, GREEN_D)}>Close</span></At>
        <At x={12} y={22} w={232} h={15} style={{ background: "#fff", border: `1px solid ${CREAM_LINE}`, borderRadius: 2, display: "flex", alignItems: "center", gap: 4, padding: "0 6px" }}>
          <svg width="8" height="8" viewBox="0 0 10 10" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round"><circle cx="4.2" cy="4.2" r="3" /><path d="M6.5 6.5 9 9" /></svg>
          <span style={text(7.5, 400, MUTED)}>Search...</span>
        </At>
        {TAGS.map((t) => <TagChip key={t[0]} t={t} />)}
        <TagChip t={TAGS[0]} selected className={P.tag1} />
        <TagChip t={TAGS[5]} selected className={P.tag2} />

        {/* everything, before the tags are picked */}
        <At x={12} y={80} w={232} h={118} className={P.all} style={{ opacity: 0 }}>
          <At x={0} y={0}><span style={text(8, 700)}>All policies</span></At>
          <At x={232 - 60} y={1}><span style={{ ...text(6.5, 400, MUTED), width: 60, textAlign: "right" }}>15 policies</span></At>
          <At x={0} y={14}><PolicyRow y={0} pages="20 pages" title="EO 12333" /></At>
          <At x={0} y={66}><PolicyRow y={0} pages="150 pages" title="CAPCO Intelligence Register" /></At>
        </At>
        {/* the policies that match the picked tags */}
        <At x={12} y={80} w={232} h={118} className={P.filtered}>
          <At x={0} y={0}><span style={text(8, 700)}>Filtered policies</span></At>
          <At x={232 - 110} y={1}><span style={{ ...text(6.5, 400, MUTED), width: 110, textAlign: "right" }}>6 policies · 2 tags active</span></At>
          <At x={0} y={14}><PolicyRow y={0} pages="7 pages" title="ICD 206: Sourcing Standards" added /></At>
          <At x={0} y={66}><PolicyRow y={0} pages="8 pages" title="ICD 203: Analytic Standards" /></At>
        </At>
      </At>

      {/* the pointer */}
      <svg className={P.cursor} width="12" height="15" viewBox="0 0 12 15" style={{ position: "absolute", left: 216, top: 111, zIndex: 4, opacity: 0, filter: "drop-shadow(0 1px 1.5px rgba(0,0,0,0.3))" }}>
        <path d="M1 1v11l3-2.6 2 4.4 2-.9-2-4.3 4-.3z" fill="#111" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
      </svg>
    </At>
  );
}

/* ───────────── The cards ───────────── */

// the ribbon: a soft band of blue light that crosses the glow behind the panel, a little different on each card
// (drawn in a 320x300 box that is stretched to the stage)
const RIBBONS = [
  "M-30 232C60 170 120 226 196 176S312 128 360 160",
  "M-30 170C50 222 130 146 210 192S320 210 360 168",
  "M-30 206C70 144 150 220 214 164S318 120 360 148",
  "M-30 156C60 212 140 152 214 196S322 184 360 144",
];

const COLS = [
  {
    title: "Canvas",
    note: "Pan in any direction. Matching passages stay on screen.",
    helps: "Edit without losing your place.",
    art: <CanvasArt />,
  },
  {
    title: "Flag to source",
    note: "The sentence, the source, and the policy behind the flag.",
    helps: "Verify flags without hunting.",
    art: <FlagArt />,
  },
  {
    title: "Queue",
    note: "What’s due, sorted and filterable by status.",
    helps: "No deadline slips past.",
    art: <QueueArt />,
  },
  {
    title: "Policy search",
    note: "Filter by relevance tag, read the policy, and add it to the report.",
    helps: "Find policies without leaving.",
    art: <PolicyArt />,
    press: P.press,
  },
] as const;

const PADX = 24;

function IdeaCard({ col, i }: { col: (typeof COLS)[number]; i: number }) {
  const ref = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  // the panel is drawn at 272x240 and scaled to the width the card gives it
  const [s, setS] = useState(1);
  // the loops only run while the card is on screen
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setPlaying(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setPlaying(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) setS(Math.round((w / PANEL_W) * 1000) / 1000);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // type grows a little with the card, not as fast as the panel
  const k = 1 + 0.35 * (s - 1);

  return (
    <article
      ref={ref}
      className="ideas-card"
      data-play={playing ? "1" : "0"}
      style={{ width: "100%", maxWidth: 560, justifySelf: "center", display: "flex", flexDirection: "column" }}
    >
      <div style={{ padding: `${Math.round(26 * k)}px ${PADX}px 0` }}>
        <h3 className="m-0" style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 26 * k, lineHeight: `${30 * k}px`, letterSpacing: "-0.01em", color: DEEP }}>
          <BlurWords>{col.title}</BlurWords>
        </h3>
        <p className="m-0" style={{ marginTop: 8, fontFamily: SANS, fontWeight: 400, fontSize: 15 * k, lineHeight: `${21 * k}px`, color: "rgba(1,40,44,0.72)" }}>
          {col.note}
        </p>
      </div>

      <div className="ideas-stage" style={{ padding: `${Math.round(18 * k)}px ${PADX}px ${Math.round(24 * k)}px`, marginTop: "auto" }}>
        <div className="ideas-glow" aria-hidden />
        <svg className="ideas-ribbon" aria-hidden width="100%" height="100%" viewBox="0 0 320 300" preserveAspectRatio="none">
          <defs>
            <linearGradient id={`ideas-rib-${i}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#3d80a1" stopOpacity="0" />
              <stop offset="0.35" stopColor="#3d80a1" stopOpacity="0.9" />
              <stop offset="0.7" stopColor={BLUE} stopOpacity="0.9" />
              <stop offset="1" stopColor={MIST} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={RIBBONS[i]} stroke={`url(#ideas-rib-${i})`} strokeWidth="38" strokeLinecap="round" fill="none" />
        </svg>
        <div ref={panelRef} className="ideas-panel" aria-hidden style={{ height: PANEL_H * s, borderRadius: 3 * s }}>
          <div style={{ position: "relative", width: PANEL_W, height: PANEL_H, transform: `scale(${s})`, transformOrigin: "0 0" }}>
            <AppBar pressClass={"press" in col ? col.press : undefined} />
            {col.art}
          </div>
        </div>
      </div>

      <div style={{ padding: `0 ${PADX}px ${Math.round(22 * k)}px` }}>
        <p className="m-0" style={{ fontFamily: SANS, fontWeight: 500, fontSize: 16 * k, lineHeight: `${22 * k}px`, color: "#0a6b6a" }}>
          {col.helps}
        </p>
      </div>
    </article>
  );
}

export function IdeasDevelopedCards() {
  return (
    <div
      className="ideas-grid w-full"
      style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))", gap: 32, maxWidth: 1152, marginInline: "auto" }}
    >
      <style>{ANIM_CSS}</style>
      {COLS.map((col, i) => (
        <IdeaCard key={col.title} col={col} i={i} />
      ))}
    </div>
  );
}
