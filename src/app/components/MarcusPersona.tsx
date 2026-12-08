import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useReducedMotion } from "motion/react";
import marcusPhoto from "@/assets/prism/marcus-persona.webp";
import { PROGRESS_BAR_HEIGHT } from "./SectionProgressBar";
import { useIsMobile } from "../lib/useIsMobile";
import { useViewportRange } from "../lib/useStableVh";

// Theme tokens (index.css): original light colours, flipped in dark mode.
const FOREST = "var(--forest)"; // green used as text
const PILL = "var(--btn-bg)"; // solid pill / badge fill
const PILL_FG = "var(--btn-fg)"; // text on the solid fill
const INK = "var(--ink)";
const LINE = "var(--line)";
const SANS = "'Roboto', sans-serif";
const MONO = "'Roboto Condensed', 'Roboto', sans-serif";

const photoShadow = "0 0 0 1px rgba(0,0,0,0.2), 0 0 2px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.1)";

const label: CSSProperties = {
  fontFamily: SANS,
  fontWeight: 700,
  fontSize: "var(--fs-sec, 15px)",
  lineHeight: "var(--lh-sec, 16px)",
  color: FOREST,
  margin: 0,
};

const body: CSSProperties = {
  fontFamily: SANS,
  fontWeight: 400,
  fontSize: "var(--fs-body, 18px)",
  lineHeight: 1.5,
  color: INK,
  margin: 0,
};

const personName: CSSProperties = {
  fontFamily: MONO,
  fontWeight: 400,
  fontSize: "var(--fs-h3, 28px)",
  lineHeight: 1.2,
  letterSpacing: "0.28px",
  margin: 0,
};

const personRole: CSSProperties = {
  fontFamily: SANS,
  fontWeight: 700,
  fontSize: "var(--fs-sec, 15px)",
  lineHeight: 1.4,
  margin: 0,
};

const personNote: CSSProperties = {
  fontFamily: SANS,
  fontWeight: 400,
  fontSize: "var(--fs-sec, 15px)",
  lineHeight: 1.4,
  margin: 0,
};

const TOOLS = [
  "Email",
  "Slack",
  "Document Editing software",
  "Policy databases",
  "In-person conversations",
  "Tangible tools such as pen and paper",
];

const NAV_H = 66;
const CHROME = NAV_H + PROGRESS_BAR_HEIGHT;
const HOLD_START = 60;
const HOLD_END = 140;
const PER_STEP = 380;
const STEP_COUNT = 5;
const DESKTOP_STAGE_W = 930;
const DESKTOP_STAGE_H = 435;
const DESKTOP_PHOTO = { w: 218, h: 290, x: (930 - 218) / 2, y: 70 };

const INTRO_LINE = "He’s a quality gate between an intelligence draft and its release to the world.";
const SUBHEAD = "Why his current tools slow him down";
const SUMMARY =
  "He stitches each report across four tools that do not talk to each other. A workspace that keeps source, policy, and edit together would let him sign off without hunting.";

type Pill = { label: string; why: string; x: number; y: number; r: number };

/** Offsets from the photo center. Hidden state is the center, scaled down, under the photo. */
const PILLS: Pill[] = [
  {
    label: "Policy databases",
    why: "He hunts policy by keyword and memory, and still misses what he does not know to search.",
    x: 219,
    y: -88,
    r: 5.16,
  },
  {
    label: "Email",
    why: "Edits arrive by email with no trail back to the report they belong to.",
    x: -173,
    y: -103,
    r: 9.26,
  },
  {
    label: "Document software",
    why: "The draft sits in one window while sources and policy live in another.",
    x: -245,
    y: -22,
    r: -5.61,
  },
  {
    label: "Pen and paper",
    why: "Status and priority live on paper, so a drop-in has no queue to land in.",
    x: 200,
    y: 6,
    r: -12.11,
  },
];

/* On a phone the 930px stage would be scaled to a third and the pills could not be read, so it gets its own,
   smaller arrangement at close to real size. There is no room beside the photo, so the pills come out from behind
   it upward and downward: two above, two below. They stay behind the photo, so while they are hidden none of
   them shows over his face. */
const STAGE_M = { w: 340, h: 340 };
const PHOTO_M = { w: 150, h: 200, x: (340 - 150) / 2, y: 70 };
const PILLS_M: Pick<Pill, "x" | "y" | "r">[] = [
  { x: 78, y: -122, r: 5.16 }, // Policy databases, above right
  { x: -72, y: -118, r: 9.26 }, // Email, above left
  { x: -62, y: 124, r: -5.61 }, // Document software, below left
  { x: 90, y: 118, r: -12.11 }, // Pen and paper, below right
];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function pillProgress(t: number, i: number) {
  return easeInOut(clamp(t - i, 0, 1));
}

function captionFor(t: number) {
  if (t < 0.45) return INTRO_LINE;
  if (t >= 4.4) return SUMMARY;
  return PILLS[Math.min(PILLS.length - 1, Math.max(0, Math.floor(t + 0.05)))].why;
}

function stickyTopFor(vh: number, stageH: number) {
  return Math.max(CHROME + 24, (vh - stageH + CHROME) / 2);
}

function ToolChip({ children }: { children: string }) {
  return (
    <span
      className="whitespace-nowrap"
      style={{
        background: PILL,
        color: PILL_FG,
        fontFamily: SANS,
        fontWeight: 500,
        fontSize: "var(--fs-label, 12px)",
        lineHeight: "normal",
        padding: "6px 10px",
        borderRadius: 100,
      }}
    >
      {children}
    </span>
  );
}

function PersonCard({
  name,
  role,
  note,
  highlight,
  compact,
}: {
  name: string;
  role: string;
  note: string;
  highlight?: boolean;
  compact?: boolean;
}) {
  const small: CSSProperties = compact ? { fontSize: "var(--fs-body)", lineHeight: "var(--lh-body)" } : {};
  return (
    <div
      className="flex flex-col min-w-0"
      style={{
        flex: 1,
        gap: 4,
        padding: compact ? "12px 14px" : "16px 20px",
        borderRadius: 15,
        background: highlight ? PILL : "var(--cream)",
        color: highlight ? PILL_FG : INK,
        boxSizing: "border-box",
      }}
    >
      <p style={compact ? { ...personName, fontSize: "var(--fs-lead)", lineHeight: 1.2 } : personName}>{name}</p>
      <p style={{ ...personRole, ...small }}>{role}</p>
      <p style={{ ...personNote, ...small }}>{note}</p>
    </div>
  );
}

function FactColumn({ title, items, compact }: { title: string; items: string[]; compact?: boolean }) {
  return (
    <div className="flex flex-col min-w-0" style={{ flex: 1, gap: compact ? 8 : 12 }}>
      <p style={label}>{title}</p>
      {items.map((item, i) => (
        <p
          key={item}
          className="m-0"
          style={{
            fontFamily: compact ? SANS : MONO,
            fontWeight: 400,
            fontSize: compact ? "var(--fs-body)" : "var(--fs-h3, 28px)",
            lineHeight: compact ? "var(--lh-body)" : 1.2,
            letterSpacing: compact ? 0 : "0.28px",
            color: INK,
            padding: compact ? "10px 0" : "16px 0",
            borderTop: `1px solid ${LINE}`,
            borderBottom: i === items.length - 1 ? `1px solid ${LINE}` : "none",
          }}
        >
          {item}
        </p>
      ))}
    </div>
  );
}

function MeetMarcusStage({ t }: { t: number }) {
  const mobile = useIsMobile();
  const subOp = clamp((t - 0.12) / 0.4, 0, 1);
  const caption = captionFor(t);

  return (
    <div className="flex flex-col items-center w-full text-center" style={{ gap: 20 }}>
      <p
        className="m-0"
        style={{ fontFamily: "'Newsreader', 'Iowan Old Style', Georgia, serif", fontWeight: 400, fontSize: "var(--fs-h1, 42px)", lineHeight: "var(--lh-h1, 48px)", letterSpacing: "-0.02em", color: INK }}
      >
        Meet Marcus
      </p>

      <MeetMarcusOrbit t={t} />

      <div className="flex flex-col items-center w-full" style={{ gap: 8, maxWidth: 520 }}>
        <p
          className="m-0"
          style={{
            fontFamily: SANS,
            fontWeight: 500,
            fontSize: "var(--fs-body, 18px)",
            lineHeight: "var(--lh-body, 24px)",
            color: FOREST,
            opacity: subOp,
            // on a phone the line's space is always kept, so the stage does not change height (and shift) as it appears
            maxHeight: subOp > 0.02 || mobile ? 48 : 0,
            overflow: "hidden",
          }}
        >
          {SUBHEAD}
        </p>
        <p className="m-0" style={{ ...body, lineHeight: mobile ? "22px" : "28px", minHeight: mobile ? 88 : 56 }}>
          {caption}
        </p>
      </div>

      {/* Tells the reader the section is not finished: the information about Marcus appears as they keep scrolling.
          The space is always kept so nothing shifts when it fades out at the last step. */}
      <div
        aria-hidden
        className={`flex items-center justify-center ${mobile ? "flex-row" : "flex-col"}`}
        // on a phone the stage already fills the screen, so the hint is a single short row that sits in the caption's spare line (the longest caption leaves one free)
        style={{ height: mobile ? 22 : 44, marginTop: mobile ? -20 : 0, gap: mobile ? 6 : 2, opacity: t < 4.4 ? 1 : 0, transition: "opacity 400ms ease", pointerEvents: "none" }}
      >
        <style>{`
          @keyframes meet-marcus-nudge { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(5px); } }
          .meet-marcus-nudge { animation: meet-marcus-nudge 1.6s ease-in-out infinite; }
          @media (prefers-reduced-motion: reduce) { .meet-marcus-nudge { animation: none; } }
        `}</style>
        <span style={{ fontFamily: SANS, fontWeight: 500, fontSize: "var(--fs-sec, 14px)", lineHeight: "var(--lh-sec, 20px)", color: INK, opacity: 0.6 }}>
          Keep scrolling
        </span>
        <svg className="meet-marcus-nudge" width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ color: FOREST }}>
          <path d="M3.5 6 8 10.5 12.5 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}

function MeetMarcusOrbit({ t }: { t: number }) {
  const mobile = useIsMobile();
  const STAGE_W = mobile ? STAGE_M.w : DESKTOP_STAGE_W;
  const STAGE_H = mobile ? STAGE_M.h : DESKTOP_STAGE_H;
  const PHOTO = mobile ? PHOTO_M : DESKTOP_PHOTO;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setScale(Math.min(1, el.clientWidth / STAGE_W));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [STAGE_W]);

  return (
    <div ref={wrapRef} className="relative w-full" style={{ maxWidth: STAGE_W, height: STAGE_H * scale }}>
      <div
        className="absolute top-0 left-1/2"
        style={{
          width: STAGE_W,
          height: STAGE_H,
          marginLeft: -STAGE_W / 2,
          transform: `scale(${scale})`,
          transformOrigin: "top center",
          isolation: "isolate",
        }}
      >
        {PILLS.map((basePill, i) => {
          const pill = mobile ? { ...basePill, ...PILLS_M[i] } : basePill;
          const p = pillProgress(t, i);
          const ox = lerp(0, pill.x, p);
          const oy = lerp(0, pill.y, p);
          const s = lerp(0.56, 1, p);
          return (
            <span
              key={pill.label}
              className="absolute whitespace-nowrap"
              style={{
                left: PHOTO.x + PHOTO.w / 2 + ox,
                top: PHOTO.y + PHOTO.h / 2 + oy,
                transform: `translate(-50%, -50%) scale(${s}) rotate(${pill.r}deg)`,
                transformOrigin: "center center",
                zIndex: 1,
                background: PILL,
                color: PILL_FG,
                fontFamily: SANS,
                fontWeight: 500,
                fontSize: "var(--fs-body, 17px)",
                lineHeight: "normal",
                padding: "9px 15px",
                borderRadius: 100,
                pointerEvents: "none",
              }}
            >
              {pill.label}
            </span>
          );
        })}
        <div
          className="absolute overflow-hidden"
          style={{
            left: PHOTO.x,
            top: PHOTO.y,
            width: PHOTO.w,
            height: PHOTO.h,
            borderRadius: 15,
            boxShadow: photoShadow,
            zIndex: 4,
            transform: "translateZ(0)",
            background: "#1f3d2b",
          }}
        >
          <img decoding="async" loading="lazy"
            src={marcusPhoto}
            alt="Marcus, intelligence analytic editor"
            className="absolute inset-0 size-full"
            style={{ objectFit: "cover", objectPosition: "center 20%" }}
          />
        </div>
      </div>
    </div>
  );
}

/** Short story-path intro: sticky scroll, pills fly out from behind the photo. */
export function MeetMarcusStrip() {
  const reduced = useReducedMotion();
  return reduced ? <MeetMarcusStage t={STEP_COUNT} /> : <MeetMarcusScrub />;
}

function MeetMarcusScrub() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(0);
  const { small: vh } = useViewportRange();
  const [stageH, setStageH] = useState(0);

  const stickyTop = stickyTopFor(vh, stageH);
  const travel = HOLD_START + STEP_COUNT * PER_STEP + HOLD_END;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => setStageH(Math.ceil(el.offsetHeight));
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let raf = 0;
    const apply = () => {
      raf = 0;
      const container = containerRef.current;
      if (!container || stageH <= 0) return;
      const scrolled = clamp(stickyTop - container.getBoundingClientRect().top, 0, travel);
      const next = clamp((scrolled - HOLD_START) / PER_STEP, 0, STEP_COUNT);
      setT((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [stageH, stickyTop, travel]);

  const ready = stageH > 0;

  return (
    <div ref={containerRef} className="relative w-full" style={{ height: ready ? stageH + travel : undefined }}>
      <div className="sticky w-full" style={{ top: stickyTop }}>
        <div ref={stageRef}>
          <MeetMarcusStage t={t} />
        </div>
      </div>
    </div>
  );
}

/** Full research persona board. */
export function MarcusPersonaCard() {
  const mobile = useIsMobile();
  const photo = (
    <div
      className="relative shrink-0 overflow-hidden"
      style={{
        width: mobile ? 112 : 340,
        maxWidth: "100%",
        aspectRatio: "340 / 521",
        borderRadius: mobile ? 8 : 15,
        boxShadow: photoShadow,
      }}
    >
      <img decoding="async" loading="lazy"
        src={marcusPhoto}
        alt="Marcus, intelligence analytic editor"
        className="absolute inset-0 size-full"
        style={{ objectFit: "cover", objectPosition: "center 18%" }}
      />
    </div>
  );
  const heading = (
    <>
      {!mobile && <p style={label}>User persona</p>}
      <div className="flex flex-col">
        <p className="m-0" style={{ fontFamily: MONO, fontWeight: 700, fontSize: "var(--fs-display, 64px)", lineHeight: 1, color: FOREST }}>
          Marcus
        </p>
        <p className="m-0" style={{ fontFamily: SANS, fontWeight: 400, fontSize: "var(--fs-lead, 20px)", lineHeight: "var(--lh-lead, 30px)", color: INK }}>
          Intelligence Analytic Editor
        </p>
      </div>
    </>
  );
  const details = (
    <>
      <div className="flex flex-col" style={{ gap: 6 }}>
        <p style={label}>Who he is</p>
        <p style={body}>
          Four years in intelligence, the last 18 months as an editor. Detail-oriented and a strong writer, he balances
          editorial rigor with tight operational timelines.
        </p>
      </div>
      <div className="flex flex-col" style={{ gap: 6 }}>
        <p style={label}>What he does</p>
        <p style={body}>
          He is the quality gate between a draft and its release. He checks reports for accuracy, clarity, sourcing and
          compliance before they move on.
        </p>
      </div>
      <div className="flex flex-col" style={{ gap: 10 }}>
        <p style={label}>Current tools</p>
        <div className="flex flex-wrap" style={{ gap: 8 }}>
          {TOOLS.map((tool) => (
            <ToolChip key={tool}>{tool}</ToolChip>
          ))}
        </div>
      </div>
    </>
  );
  const connector = (
    <div className="flex justify-center" aria-hidden>
      <span style={{ width: 2, height: mobile ? 16 : 28, background: "var(--muted)" }} />
    </div>
  );

  return (
    <div className="flex flex-col w-full items-start" style={{ gap: mobile ? 32 : 64 }}>
      <div className="flex w-full items-stretch" style={{ gap: mobile ? 28 : 40, flexWrap: "wrap" }}>
        {mobile ? (
          <div className="flex flex-col w-full min-w-0" style={{ gap: 20 }}>
            <div className="flex items-center" style={{ gap: 20 }}>
              {photo}
              <div className="flex flex-col min-w-0" style={{ gap: 6 }}>{heading}</div>
            </div>
            {details}
          </div>
        ) : (
          <div className="flex items-start min-w-0 max-md:flex-col" style={{ gap: 40, flex: "1 0 720px", maxWidth: "100%" }}>
            {photo}
            <div className="flex flex-col min-w-0" style={{ gap: 10, maxWidth: 400 }}>
              {heading}
              {details}
            </div>
          </div>
        )}

        <div className="flex flex-col" style={{ flex: mobile ? "1 1 100%" : "1 0 440px", maxWidth: "100%", gap: mobile ? 10 : 16, minWidth: 0 }}>
          <p style={label}>Who’s around him</p>
          <div className="flex" style={{ gap: mobile ? 10 : 16 }}>
            <PersonCard
              compact={mobile}
              name="Raymond"
              role="Senior Reporting Authority"
              note="Consulted on sensitive wording and guidance"
            />
            <PersonCard
              compact={mobile}
              name="Aisha"
              role="Senior Report Releaser"
              note="Sends reports for a final check, then releases them"
            />
          </div>
          {connector}
          <PersonCard
            compact={mobile}
            name="Marcus"
            role="Intelligence Analytic Editor"
            note="Reviews every draft before it moves on to release"
            highlight
          />
          {connector}
          <PersonCard
            compact={mobile}
            name="Jordan"
            role="Entry-level reporter"
            note="Writes the drafts and receives Marcus’s feedback"
          />
        </div>
      </div>

      <div className="flex w-full items-start max-lg:flex-col" style={{ gap: mobile ? 24 : 40 }}>
        <FactColumn
          compact={mobile}
          title="Responsibilities"
          items={[
            "Reviewing reports for accuracy, clarity, and compliance",
            "Providing constructive feedback to improve reporting quality",
          ]}
        />
        <FactColumn
          compact={mobile}
          title="Challenges"
          items={[
            "Juggling several high-priority reports at once, each with its own deadline",
            "Tracking reports through a complicated workflow",
          ]}
        />
        <FactColumn
          compact={mobile}
          title="Needs"
          items={[
            "Workflow tools that show report status and priority",
            "Easy access to reference material and policy guidance",
          ]}
        />
      </div>
    </div>
  );
}
