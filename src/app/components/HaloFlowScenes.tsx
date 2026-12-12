import type { ReactNode } from "react";

/* Small animated mid-fidelity screens for the Halo task flow tooltips. Each is a simplified redraw of the real hi-fi
   screen: the same layout, photos as soft blocks, and text as plain bars, so the structure reads and nothing has to be
   read. One short loop shows what happens there, in the spirit of the Prism concept scenes.
   Everything sits on a 320 x 200 grid: a 16 header, 16px side margins, and widths chosen so rows centre on x = 160.
   Built to cost nothing: plain SVG, CSS animations on transform and opacity only (see .hs-* in index.css), and a scene
   only exists while its tooltip is open. */

const BG1 = "#0d1630";
const BG2 = "#22305c";
const HEAD = "#2b3454";
const PANEL = "#252d49";
const PANEL2 = "#2f3859";
const DEEP = "#10172c";
const CREAM = "#f2e6d6";
const MUTE = "#98a0ba";
const LINE = "#3a4366";
const BLUE = "#6f86d6";
const PAPER = "#f4f1ec";
const FONT = "'Roboto', sans-serif";

/** A line of text, drawn as a bar. `x` is its left edge, `y` its vertical centre. */
function Bar({ x, y, w, h = 3, c = MUTE, o = 0.6 }: { x: number; y: number; w: number; h?: number; c?: string; o?: number }) {
  return <rect x={x} y={y - h / 2} width={w} height={h} rx={h / 2} fill={c} opacity={o} />;
}
/** A heading: a taller, brighter bar. */
function Head({ x, y, w, h = 4.5 }: { x: number; y: number; w: number; h?: number }) {
  return <Bar x={x} y={y} w={w} h={h} c={CREAM} o={0.9} />;
}
/** A bar centred on `cx`. */
function CBar({ cx, y, w, h = 3, c = MUTE, o = 0.6 }: { cx: number; y: number; w: number; h?: number; c?: string; o?: number }) {
  return <Bar x={cx - w / 2} y={y} w={w} h={h} c={c} o={o} />;
}
function CHead({ cx, y, w, h = 4.5 }: { cx: number; y: number; w: number; h?: number }) {
  return <Head x={cx - w / 2} y={y} w={w} h={h} />;
}
/** A short real word, only where the word is the point (Talk, Type, Yes, No). Centred on (cx, cy). */
function Word({ cx, cy, s, size = 7.5, fill = CREAM }: { cx: number; cy: number; s: string; size?: number; fill?: string }) {
  return (
    <text x={cx} y={cy + size * 0.35} fontSize={size} fill={fill} fontWeight={600} textAnchor="middle" fontFamily={FONT}>
      {s}
    </text>
  );
}

/** The product's frame: navy ground and the Showcase header (two logo lines, a divider, the Halo name, an avatar). */
function Frame({ id, children }: { id: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 320 200" aria-hidden className="hs" style={{ display: "block", width: "100%", height: "auto" }}>
      <defs>
        <linearGradient id={`hs-bg-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BG1} />
          <stop offset="1" stopColor={BG2} />
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill={`url(#hs-bg-${id})`} />
      <rect width="320" height="16" fill={HEAD} />
      <Bar x={8} y={5.8} w={40} h={3.4} c={CREAM} o={0.9} />
      <Bar x={8} y={10.4} w={40} h={1.8} />
      <rect x={56} y={4} width={0.6} height={8} fill={LINE} />
      <Bar x={62} y={5.8} w={44} h={3.2} c={CREAM} o={0.8} />
      <Bar x={62} y={10.4} w={28} h={1.8} />
      <circle cx={306} cy={8} r={4.5} fill="#8a7d72" />
      {children}
    </svg>
  );
}

/** A mic icon, centred on (cx, cy). */
function Mic({ cx, cy, c = CREAM }: { cx: number; cy: number; c?: string }) {
  return (
    <g fill="none" stroke={c} strokeWidth={0.9} strokeLinecap="round">
      <rect x={cx - 2} y={cy - 5} width={4} height={7} rx={2} />
      <path d={`M ${cx - 4} ${cy - 1.5} a 4 4 0 0 0 8 0`} />
      <path d={`M ${cx} ${cy + 2.5} v 2.5`} />
    </g>
  );
}

/** The message bar: a history circle on the left, the field, and a mic on the right, both centred on the bar's middle line.
    With `icons` off it is just the field, leaving room on the right for a button. */
function MsgBar({ x, y, w, h = 24, icons = true, children }: { x: number; y: number; w: number; h?: number; icons?: boolean; children?: ReactNode }) {
  const cy = y + h / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(14, h / 2)} fill={PANEL} />
      {icons ? (
        <>
          <rect x={x + 22} y={y + 3} width={w - 44} height={h - 6} rx={Math.min(11, (h - 6) / 2)} fill={DEEP} />
          <circle cx={x + 11} cy={cy} r={3.6} fill="none" stroke={MUTE} strokeWidth={0.8} />
          <Mic cx={x + w - 11} cy={cy} />
        </>
      ) : (
        <rect x={x + 6} y={y + 6} width={w - 40} height={h - 12} rx={10} fill={DEEP} />
      )}
      {children}
    </g>
  );
}

function Check({ x, y, on = false, delay = 0 }: { x: number; y: number; on?: boolean; delay?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={6} height={6} rx={1.5} fill="none" stroke={MUTE} strokeWidth={0.8} />
      {on && (
        <g className="hs-a hs-tick" style={{ ["--d" as string]: `${delay}s` }}>
          <rect x={x} y={y} width={6} height={6} rx={1.5} fill={BLUE} />
          <path d={`M ${x + 1.4} ${y + 3.2} l 1.5 1.5 l 2.3 -2.9`} fill="none" stroke="#fff" strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
}

/** A slide thumbnail, in one of four looks taken from the generated decks. */
function Slide({ x, y, w, h, kind }: { x: number; y: number; w: number; h: number; kind: "room" | "solution" | "dark" | "info" }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={4} fill={PAPER} />
      {kind === "room" && (
        <>
          <Bar x={x + 5} y={y + 6} w={w * 0.3} h={2.4} c="#b9b3ab" o={1} />
          <rect x={x + 5} y={y + 12} width={w * 0.4} height={h - 17} rx={2} fill="#c9b8a2" />
          <rect x={x + 9 + w * 0.4} y={y + 12} width={w - 14 - w * 0.4} height={(h - 20) / 2} rx={2} fill="#8f9aa6" />
          <rect x={x + 9 + w * 0.4} y={y + 16 + (h - 20) / 2} width={w - 14 - w * 0.4} height={(h - 20) / 2} rx={2} fill="#a7876a" />
        </>
      )}
      {kind === "solution" && (
        <>
          <path d={`M ${x + w * 0.62} ${y} L ${x + w - 4} ${y} Q ${x + w} ${y} ${x + w} ${y + 4} L ${x + w} ${y + h * 0.36} Z`} fill="#e9814a" opacity={0.85} />
          <Bar x={x + 5} y={y + 6} w={w * 0.3} h={2.4} c="#b9b3ab" o={1} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={x + 5 + (i % 2) * (w * 0.36 + 4)} y={y + h * 0.4 + Math.floor(i / 2) * (h * 0.27)} width={w * 0.36} height={h * 0.2} rx={2} fill={i === 1 || i === 2 ? "#f0c24b" : "#e0584f"} opacity={0.85} />
          ))}
        </>
      )}
      {kind === "dark" && (
        <>
          <path d={`M ${x} ${y + h * 0.58} V ${y + 4} Q ${x} ${y} ${x + 4} ${y} H ${x + w - 4} Q ${x + w} ${y} ${x + w} ${y + 4} V ${y + h * 0.58} Z`} fill="#5b4a42" />
          <rect x={x + w * 0.16} y={y} width={3} height={h * 0.58} fill="#a77d5a" opacity={0.7} />
          <rect x={x + w * 0.46} y={y} width={3} height={h * 0.58} fill="#a77d5a" opacity={0.7} />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={x + w * (0.2 + i * 0.2)} cy={y + h * 0.78} r={2.2} fill={["#e0584f", "#e0584f", "#f0c24b", "#5b8fd6"][i]} />
          ))}
        </>
      )}
      {kind === "info" && (
        <>
          <Bar x={x + 5} y={y + 6} w={w * 0.34} h={2.4} c="#b9b3ab" o={1} />
          <circle cx={x + w * 0.22} cy={y + h * 0.64} r={h * 0.2} fill="#e9814a" opacity={0.85} />
          <circle cx={x + w * 0.5} cy={y + h * 0.64} r={h * 0.2} fill="#e0584f" opacity={0.85} />
          <circle cx={x + w * 0.78} cy={y + h * 0.64} r={h * 0.2} fill="#f0c24b" opacity={0.9} />
        </>
      )}
    </g>
  );
}

/** A photo card from the launch and Prepare screens: a picture block over a cream caption. */
function PhotoCard({ x, y, w, h, photoH, tone }: { x: number; y: number; w: number; h: number; photoH: number; tone: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#e9d9c6" />
      <path d={`M ${x} ${y + photoH} V ${y + 10} Q ${x} ${y} ${x + 10} ${y} H ${x + w - 10} Q ${x + w} ${y} ${x + w} ${y + 10} V ${y + photoH} Z`} fill={tone} opacity={0.75} />
      <Bar x={x + 8} y={y + h - 17} w={w * 0.3} h={2.4} c="#8a7a68" o={0.8} />
      <Bar x={x + 8} y={y + h - 9} w={w * 0.62} h={3.6} c="#4a3a2c" o={0.85} />
    </g>
  );
}

function Cursor({ cls }: { cls: string }) {
  return (
    <g className={`hs-cursor ${cls}`}>
      <path d="M 0 0 L 0 10 L 2.8 7.6 L 5 12 L 6.9 11.1 L 4.8 6.8 L 8.2 6.6 Z" fill="#fff" stroke="#1b2342" strokeWidth={0.7} strokeLinejoin="round" />
    </g>
  );
}

const SCENES: Record<string, () => ReactNode> = {
  /* Homepage: the launch page; a brief is typed into the message bar */
  home: () => (
    <Frame id="home">
      <CHead cx={160} y={36} w={100} h={5} />
      <CBar cx={160} y={46} w={84} h={3.4} c={CREAM} o={0.7} />
      <CBar cx={160} y={57} w={120} h={3} />
      <g className="hs-a hs-float">
        <PhotoCard x={56} y={70} w={96} h={66} photoH={44} tone="#7e8aa8" />
      </g>
      {[0, 1].map((i) => (
        <g key={i} className="hs-a hs-pop" style={{ ["--d" as string]: `${0.2 + i * 0.25}s` }}>
          <rect x={160} y={70 + i * 37} width={104} height={29} rx={8} fill={PANEL} />
          <rect x={164} y={74 + i * 37} width={21} height={21} rx={5} fill={i ? "#8f7f6c" : "#8a8f7f"} />
          <Bar x={192} y={80 + i * 37} w={22} h={3} c={CREAM} o={0.85} />
          <Bar x={192} y={86 + i * 37} w={60} h={2.2} />
          <Bar x={192} y={91 + i * 37} w={48} h={2.2} />
        </g>
      ))}
      <CBar cx={160} y={150} w={74} h={3.4} />
      <MsgBar x={40} y={162} w={240}>
        <Bar x={70} y={174} w={112} h={3.4} c="#aab2d6" o={0.8} />
        <rect className="hs-reveal" x={68} y={170} width={116} height={8} fill={DEEP} />
        <rect className="hs-blink" x={185} y={170.5} width={0.9} height={7} fill={CREAM} />
      </MsgBar>
    </Frame>
  ),

  /* Input: Talk (the mic) or Type (the field) */
  input: () => (
    <Frame id="input">
      <CHead cx={160} y={44} w={120} h={4.5} />
      <MsgBar x={30} y={78} w={260} h={34}>
        <Bar x={62} y={95} w={80} h={3.6} c="#aab2d6" o={0.8} />
        <rect className="hs-reveal-late" x={60} y={91} width={84} height={8} fill={DEEP} />
        <rect className="hs-blink hs-win-b" x={145} y={91.5} width={0.9} height={7} fill={CREAM} />
      </MsgBar>
      <circle className="hs-a hs-win-a" cx={279} cy={95} r={11} fill="none" stroke={BLUE} strokeWidth={1.5} />
      <rect className="hs-a hs-win-b" x={52} y={81} width={216} height={28} rx={11} fill="none" stroke={BLUE} strokeWidth={1.3} />
      <path d="M 279 116 V 128" stroke={LINE} strokeWidth={0.9} />
      <path d="M 160 116 V 128" stroke={LINE} strokeWidth={0.9} />
      <Word cx={279} cy={138} s="Talk" fill={MUTE} />
      <Word cx={160} cy={138} s="Type" fill={MUTE} />
      <g className="hs-a hs-win-a">
        <path d="M 279 116 V 128" stroke={BLUE} strokeWidth={0.9} />
        <Word cx={279} cy={138} s="Talk" />
      </g>
      <g className="hs-a hs-win-b">
        <path d="M 160 116 V 128" stroke={BLUE} strokeWidth={0.9} />
        <Word cx={160} cy={138} s="Type" />
      </g>
      <Cursor cls="hs-cur-input" />
    </Frame>
  ),

  /* Choose a voice: the four tones, tried in turn */
  choose: () => (
    <Frame id="choose">
      <rect x={40} y={44} width={52} height={52} rx={8} fill={PANEL} opacity={0.45} />
      <rect x={228} y={44} width={52} height={52} rx={8} fill={PANEL} opacity={0.45} />
      <rect x={100} y={30} width={120} height={146} rx={14} fill="#1b2342" />
      {[0, 1, 2, 3].map((i) => {
        const x = 106 + (i % 2) * 58;
        const y = 40 + Math.floor(i / 2) * 40;
        return (
          <g key={i}>
            <rect x={x} y={y} width={50} height={32} rx={7} fill={PANEL2} />
            <rect className="hs-a hs-hl4" x={x} y={y} width={50} height={32} rx={7} fill={BLUE} style={{ ["--d" as string]: `${i * 1.5}s` }} />
            <CBar cx={x + 25} y={y + 16} w={22} h={3.6} c={CREAM} o={0.9} />
          </g>
        );
      })}
      <CBar cx={160} y={128} w={76} h={2.4} />
      <CBar cx={160} y={134} w={52} h={2.4} />
      <rect x={112} y={146} width={96} height={0.6} fill={LINE} />
      <path d="M 157 158 l 6 6 m 0 -6 l -6 6" stroke={MUTE} strokeWidth={0.9} strokeLinecap="round" />
    </Frame>
  ),

  /* Speak the brief: the orb listens and the words appear */
  speak: () => (
    <Frame id="speak">
      <defs>
        <radialGradient id="hs-orb" cx="0.5" cy="0.28" r="0.8">
          <stop offset="0" stopColor="#c3cfe2" />
          <stop offset="0.5" stopColor="#5f86b3" />
          <stop offset="1" stopColor="#1d3a63" />
        </radialGradient>
      </defs>
      <circle className="hs-a hs-pulse" cx={160} cy={72} r={52} fill="none" stroke={BLUE} strokeWidth={1} opacity={0.25} style={{ ["--d" as string]: "0.4s" }} />
      <circle className="hs-a hs-pulse" cx={160} cy={72} r={44} fill="url(#hs-orb)" />
      <CBar cx={160} y={72} w={46} h={3.6} c="#e7eef8" o={0.85} />
      <rect x={60} y={126} width={200} height={30} rx={11} fill={DEEP} />
      <Bar x={72} y={136} w={132} h={3.2} c="#a7b0d8" o={0.8} />
      <Bar x={72} y={146} w={92} h={3.2} c="#a7b0d8" o={0.8} />
      <rect className="hs-reveal" x={70} y={132} width={136} height={8} fill={DEEP} />
      <rect className="hs-reveal-late" x={70} y={142} width={136} height={8} fill={DEEP} />
      <rect x={128} y={166} width={64} height={18} rx={9} fill="#2a3150" />
      <path d="M 137 172 l 6 6 m 0 -6 l -6 6" stroke={CREAM} strokeWidth={0.9} strokeLinecap="round" />
      <circle className="hs-a hs-pulse" cx={160} cy={175} r={7} fill="#1b2342" />
      <Mic cx={160} cy={176} c="#9fb2ff" />
      <circle cx={180} cy={175} r={3} fill="none" stroke={CREAM} strokeWidth={0.9} />
    </Frame>
  ),

  /* Type client needs: the brief is written into the bar */
  type: () => (
    <Frame id="type">
      <CHead cx={160} y={44} w={96} h={5} />
      <CBar cx={160} y={55} w={110} h={3.2} c={CREAM} o={0.6} />
      <MsgBar x={36} y={70} w={248} h={58} icons={false}>
        <Bar x={54} y={93} w={140} h={3.4} c="#aab2d6" o={0.8} />
        <Bar x={54} y={104} w={100} h={3.4} c="#aab2d6" o={0.8} />
        <rect className="hs-reveal" x={52} y={89} width={144} height={8} fill={DEEP} />
        <rect className="hs-reveal-late" x={52} y={100} width={104} height={8} fill={DEEP} />
        <rect className="hs-blink" x={156} y={100.5} width={0.9} height={7} fill={CREAM} />
        <circle className="hs-a hs-win-b" cx={267} cy={99} r={8} fill={BLUE} />
        <path d="M 264.5 99 h 5 m -2.2 -2.4 l 2.2 2.4 l -2.2 2.4" stroke="#fff" strokeWidth={0.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </MsgBar>
      <rect x={44} y={146} width={70} height={14} rx={7} fill={PANEL} />
      <rect x={122} y={146} width={84} height={14} rx={7} fill={PANEL} />
      <rect x={214} y={146} width={62} height={14} rx={7} fill={PANEL} />
    </Frame>
  ),

  /* Prepare: three resources to research the client */
  prepare: () => (
    <Frame id="prepare">
      <CHead cx={160} y={32} w={160} h={4} />
      <CBar cx={160} y={41} w={110} h={3.4} c={CREAM} o={0.6} />
      {[0, 1, 2].map((i) => {
        const x = 16 + i * 100;
        return (
          <g key={i}>
            <rect x={x} y={50} width={88} height={32} rx={9} fill={PANEL} />
            <rect x={x + 4} y={54} width={24} height={24} rx={6} fill={["#9a8f7e", "#7f8aa6", "#a08a70"][i]} />
            <Bar x={x + 34} y={60} w={6} h={3} c={CREAM} o={0.9} />
            <Bar x={x + 34} y={67} w={48} h={2.6} c={CREAM} o={0.7} />
            <Bar x={x + 34} y={73} w={36} h={2.6} c={CREAM} o={0.7} />
            <PhotoCard x={x} y={90} w={88} h={70} photoH={44} tone={["#8a96a8", "#7f8aa6", "#93917f"][i]} />
            <rect className="hs-a hs-hl3" x={x - 3} y={47} width={94} height={117} rx={11} fill="none" stroke={BLUE} strokeWidth={1.6} style={{ ["--d" as string]: `${i * 2}s` }} />
          </g>
        );
      })}
      <rect x={134} y={170} width={52} height={16} rx={4} fill={PANEL2} />
      <CBar cx={160} y={178} w={22} h={3.6} c={CREAM} o={0.9} />
      <rect className="hs-a hs-win-b" x={132} y={168} width={56} height={20} rx={6} fill="none" stroke={BLUE} strokeWidth={1.4} />
    </Frame>
  ),

  /* Deck builder: three questions; the industry is ticked */
  deck: () => (
    <Frame id="deck">
      <rect x={16} y={24} width={74} height={92} rx={10} fill={PANEL} />
      <Head x={24} y={35} w={40} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={24 + i * 12} y={42} width={9} height={2} rx={1} fill={i === 0 ? "#c7ccdd" : MUTE} opacity={i === 0 ? 1 : 0.5} />
      ))}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Bar x={24} y={56 + i * 20} w={52} h={2.6} c={CREAM} o={i === 0 ? 0.85 : 0.5} />
          <Bar x={24} y={62 + i * 20} w={38} h={2.6} c={CREAM} o={i === 0 ? 0.85 : 0.5} />
        </g>
      ))}
      <rect x={98} y={24} width={206} height={122} rx={12} fill={PANEL} />
      <Head x={108} y={35} w={124} h={4.5} />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2].map((c) => {
          const x = 108 + c * 66;
          const y = 48 + r * 15;
          const lw = [34, 40, 28, 36, 42, 30, 38, 26, 34, 30, 36, 28][r * 3 + c];
          return (
            <g key={`${r}-${c}`}>
              <Check x={x} y={y} on={r === 3 && c === 0} delay={0.9} />
              <Bar x={x + 10} y={y + 3} w={lw} h={2.8} c={CREAM} o={0.7} />
            </g>
          );
        }),
      )}
      <rect x={108} y={114} width={38} height={16} rx={4} fill={PANEL2} />
      <CBar cx={127} y={122} w={16} h={3.6} c={CREAM} o={0.9} />
      <rect className="hs-a hs-win-b" x={106} y={112} width={42} height={20} rx={6} fill="none" stroke={BLUE} strokeWidth={1.3} />
    </Frame>
  ),

  /* Build deck: slides appear one by one */
  build: () => (
    <Frame id="build">
      <rect x={16} y={24} width={288} height={162} rx={14} fill="#1c2442" />
      <Head x={28} y={38} w={92} h={5} />
      <Bar x={28} y={48} w={140} h={2.6} />
      {[
        ["room", 0, 0],
        ["solution", 1, 0],
        ["dark", 2, 0],
        ["info", 0, 1],
        ["room", 1, 1],
        ["dark", 2, 1],
      ].map(([k, c, r], i) => (
        <g key={i} className="hs-a hs-pop" style={{ ["--d" as string]: `${0.25 + i * 0.45}s` }}>
          <Slide x={26 + (c as number) * 92} y={60 + (r as number) * 52} w={84} h={46} kind={k as "room"} />
        </g>
      ))}
      <rect x={26} y={170} width={268} height={3} rx={1.5} fill={LINE} />
      <rect className="hs-fill" x={26} y={170} width={268} height={3} rx={1.5} fill={BLUE} />
    </Frame>
  ),

  /* View generated deck: the viewer, stepping through the slides */
  view: () => (
    <Frame id="view">
      <defs>
        <clipPath id="hs-view-clip">
          <rect x={80} y={44} width={224} height={114} rx={10} />
        </clipPath>
      </defs>
      <circle cx={24} cy={30} r={6} fill="none" stroke={CREAM} strokeWidth={0.9} />
      <path d="M 25.5 27.5 l -3 2.5 l 3 2.5" fill="none" stroke={CREAM} strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" />
      <Bar x={36} y={30} w={22} h={3.4} c={CREAM} o={0.8} />
      <Head x={100} y={30} w={44} h={4.5} />
      <rect x={150} y={25} width={0.6} height={10} fill={LINE} />
      <Bar x={156} y={30} w={50} h={3.4} c={CREAM} o={0.7} />
      <rect x={236} y={22} width={68} height={16} rx={4} fill={PANEL2} />
      <CBar cx={270} y={30} w={44} h={3.2} c={CREAM} o={0.85} />
      <rect x={16} y={44} width={56} height={146} rx={9} fill={PANEL} />
      <Bar x={24} y={53} w={30} h={3} c={CREAM} o={0.8} />
      <Slide x={22} y={60} w={44} h={28} kind="room" />
      <Slide x={22} y={94} w={44} h={28} kind="solution" />
      <Slide x={22} y={128} w={44} h={28} kind="dark" />
      {[60, 94].map((y, i) => (
        <rect key={y} className="hs-a hs-hl3" x={20} y={y - 2} width={48} height={32} rx={6} fill="none" stroke="#e7d3bd" strokeWidth={1.4} style={{ ["--d" as string]: `${i * 3}s` }} />
      ))}
      <rect x={80} y={44} width={224} height={114} rx={10} fill={PAPER} />
      <g clipPath="url(#hs-view-clip)">
        <circle cx={292} cy={64} r={32} fill="#c8836a" opacity={0.55} />
        <circle cx={308} cy={46} r={14} fill={PAPER} />
      </g>
      <g className="hs-a hs-xfa">
        <Bar x={94} y={62} w={64} h={6} c="#2a2a2a" o={0.85} />
        {[112, 156, 200].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy={98} r={12} fill="none" stroke="#d9693f" strokeWidth={1.6} />
            <CBar cx={cx} y={120} w={30} h={3} c="#3a3a3a" o={0.7} />
            <CBar cx={cx} y={128} w={34} h={2.2} c="#bdb8b0" o={0.9} />
            <CBar cx={cx} y={133} w={28} h={2.2} c="#bdb8b0" o={0.9} />
          </g>
        ))}
      </g>
      <g className="hs-a hs-xfb">
        <Bar x={94} y={62} w={72} h={6} c="#2a2a2a" o={0.85} />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={94 + (i % 2) * 64} y={78 + Math.floor(i / 2) * 36} width={56} height={28} rx={4} fill={["#e0584f", "#f0c24b", "#f0c24b", "#e0584f"][i]} opacity={0.85} />
        ))}
      </g>
      <rect x={80} y={164} width={224} height={26} rx={6} fill={PANEL} />
      <Bar x={90} y={172} w={24} h={3} c={CREAM} o={0.85} />
      <Bar x={90} y={181} w={190} h={2.4} />
    </Frame>
  ),

  /* Satisfied with the deck?: not yet, so it is rebuilt; then yes */
  satisfied: () => (
    <Frame id="satisfied">
      <Head x={22} y={34} w={124} h={5} />
      <Bar x={22} y={44} w={170} h={2.6} />
      <g className="hs-a hs-flash">
        {[
          ["room", 0, 0],
          ["solution", 1, 0],
          ["dark", 2, 0],
          ["info", 0, 1],
          ["room", 1, 1],
          ["dark", 2, 1],
        ].map(([k, c, r], i) => (
          <Slide key={i} x={22 + (c as number) * 95} y={56 + (r as number) * 48} w={86} h={42} kind={k as "room"} />
        ))}
      </g>
      <Head x={22} y={168} w={92} h={4} />
      <rect x={190} y={159} width={50} height={18} rx={9} fill={PANEL2} />
      <rect x={248} y={159} width={50} height={18} rx={9} fill={PANEL2} />
      <rect className="hs-a hs-win-no" x={190} y={159} width={50} height={18} rx={9} fill={BLUE} />
      <rect className="hs-a hs-win-yes" x={248} y={159} width={50} height={18} rx={9} fill="#4f9c74" />
      <Word cx={215} cy={168} s="No" size={7} />
      <Word cx={273} cy={168} s="Yes" size={7} />
      <Cursor cls="hs-cur-sat" />
    </Frame>
  ),

  /* Solution Finder: tick the client's unmet needs */
  finder: () => (
    <Frame id="finder">
      <rect x={16} y={24} width={76} height={64} rx={10} fill={PANEL} />
      <Head x={24} y={34} w={40} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Bar x={24} y={47 + i * 13} w={54} h={2.4} c={CREAM} o={0.6} />
          <Bar x={24} y={52 + i * 13} w={38} h={2.4} c={CREAM} o={0.6} />
        </g>
      ))}
      <rect x={16} y={96} width={76} height={46} rx={10} fill={PANEL} />
      <Head x={24} y={106} w={54} />
      <Bar x={24} y={118} w={54} h={2.4} c={CREAM} o={0.6} />
      <Bar x={24} y={123} w={40} h={2.4} c={CREAM} o={0.6} />
      <rect x={100} y={24} width={204} height={164} rx={12} fill={PANEL} />
      <Head x={110} y={34} w={150} h={4.5} />
      <Head x={110} y={43} w={90} h={4.5} />
      <Bar x={110} y={57} w={52} h={3.6} c={CREAM} o={0.7} />
      {[
        [true, 0.6, 104, 68],
        [false, 0, 88, 52],
        [true, 1.6, 78, 40],
        [false, 0, 108, 64],
        [true, 2.6, 112, 70],
      ].map(([on, d, w1, w2], i) => (
        <g key={i}>
          <Check x={110} y={67 + i * 22} on={on as boolean} delay={d as number} />
          <Bar x={121} y={70 + i * 22} w={w1 as number} h={2.8} c={CREAM} o={0.75} />
          <Bar x={121} y={76 + i * 22} w={w2 as number} h={2.4} c={CREAM} o={0.45} />
        </g>
      ))}
    </Frame>
  ),

  /* Found solutions: offerings that fit, the priority ones marked */
  found: () => (
    <Frame id="found">
      <rect x={16} y={22} width={288} height={168} rx={14} fill="#1c2442" />
      <circle cx={32} cy={36} r={6} fill="none" stroke={CREAM} strokeWidth={0.9} />
      <path d="M 33.5 33.5 l -3 2.5 l 3 2.5" fill="none" stroke={CREAM} strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" />
      <Bar x={44} y={36} w={22} h={3.4} c={CREAM} o={0.8} />
      <Head x={28} y={56} w={104} h={5} />
      <Bar x={28} y={66} w={172} h={2.6} />
      {[28, 166].map((x, i) => (
        <g key={x} className="hs-a hs-pop" style={{ ["--d" as string]: `${0.2 + i * 0.35}s` }}>
          <PhotoCard x={x} y={78} w={126} h={100} photoH={66} tone={i ? "#a08a70" : "#8a96a8"} />
          {i === 0 && (
            <g className="hs-a hs-pulse">
              <rect x={x} y={84} width={56} height={10} rx={2} fill="#e0584f" />
              <Bar x={x + 6} y={89} w={38} h={2.6} c="#fff" o={0.95} />
            </g>
          )}
        </g>
      ))}
    </Frame>
  ),
};

export function hasScene(id: string) {
  return id in SCENES;
}

export function HaloScene({ id }: { id: string }) {
  const draw = SCENES[id];
  return draw ? <>{draw()}</> : null;
}
