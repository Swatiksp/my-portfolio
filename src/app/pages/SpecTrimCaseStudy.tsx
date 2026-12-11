import { SiteFooter } from "../components/SiteFooter";
import { BlurWords } from "../components/BlurReveal";
import { SiteNav } from "../components/SiteNav";
import { useContext, useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { TypeIn } from "../components/TypeIn";
import { CaseHero, HeroPill } from "../components/CaseHero";
import herosBg from "@/assets/craft-poster/s-bg.webp";
import herosShot from "@/assets/craft-poster/s-shot.webp";
import { motion } from "motion/react";
import { Focus, FocusCtx, LensDrift, revealText, SectionFocusProvider } from "../components/SectionReveal";
import { PROJECTS } from "../data/projects";
import { StepScrollScene } from "../components/StepScrollScene";
import { EdgeGlyphs } from "../components/EdgeGlyphs";
import { SectionProgressBar, PROGRESS_BAR_HEIGHT } from "../components/SectionProgressBar";
import { SddLifecycleCompare } from "../components/SddLifecycleCompare";
import { IDEA_COLOR } from "../components/SddDiagram";
import type { IdeaId } from "../components/SddDiagram";
import type { IdeaLink } from "../components/SddLifecycleCompare";
import { ConceptScrollStory } from "../components/ConceptScrollStory";
import { ScreensGallery } from "../components/ScreensGallery";
import { PainClusters } from "../components/ResearchStory";
import userFlowSvg from "@/assets/research/user-flow.svg";
import lifecycle from "@/assets/research/lifecycle.png";
import userFlow from "@/assets/research/user-flow.webp";
import { ExpandableImage } from "../components/ExpandableImage";
import { MindMapTour } from "../components/MindMapTour";
import { EcosystemTour, JourneyTour, StakeholderTour } from "../components/mapTours";
import { ProblemDeck } from "../components/ProblemDeck";
import { VersionPreview } from "../components/VersionPreview";
import { PhotoGallery } from "../components/PhotoGallery";
import { ReportButton, QuestionsButton, ScenariosButton, type TestQuestion, type TestScenario } from "../components/ReportViewer";
import report1 from "@/assets/user-test/report-1.webp";
import report2 from "@/assets/user-test/report-2.webp";
import v1a from "@/assets/versions/v1-1-spec-input.png";
import v1b from "@/assets/versions/v1-2-compiler-result.png";
import v1c from "@/assets/versions/v1-3-review-plan.png";
import v1d from "@/assets/versions/v1-4-assumption-detail.png";
import v1e from "@/assets/versions/v1-7-node-view.png";
import v2a from "@/assets/versions/v2-8-spec-map.png";
import v2b from "@/assets/versions/v2-8b-goals-context.png";
import v2c from "@/assets/versions/v2-8c-edge-cases.png";
import v2d from "@/assets/versions/v2-8d-decisions-assumptions.png";
import v2e from "@/assets/versions/v2-8e-plan-approved.png";
import sym1 from "@/assets/symposium/01.webp";
import sym2 from "@/assets/symposium/02.webp";
import sym3 from "@/assets/symposium/03.webp";
import sym4 from "@/assets/symposium/04.webp";
import sym5 from "@/assets/symposium/05.webp";
import sym6 from "@/assets/symposium/06.webp";
import sym8 from "@/assets/symposium/08.webp";
import sym9 from "@/assets/symposium/09.webp";
import sym10 from "@/assets/symposium/10.webp";
import ut1 from "@/assets/user-test/01-enter-the-spec.webp";
import ut2 from "@/assets/user-test/02-spec-map.webp";
import ut3 from "@/assets/user-test/03-part-goals-and-context.webp";
import ut4 from "@/assets/user-test/04-part-acceptance-criteria.webp";
import ut5 from "@/assets/user-test/05-spec-map-export-to-copilot.webp";


const C = {
  forest: "var(--forest)",
  prism: "#396f4e",
  ink: "var(--ink)",
  cream: "var(--cream)",
  sand: "var(--sand)",
  line: "var(--line)",
  bar: "var(--bar)",
};
const MONO = "'Roboto Condensed', 'Roboto', sans-serif";
const SANS = "'Roboto', sans-serif";
const NAV = "'Plus Jakarta Sans', sans-serif";

const NAV_H = 66;
const STEP_DIM = "rgba(var(--ink-rgb),0.25)";
const SCENE_MAX = 1167;

const T = {
  eyebrow: {
    fontFamily: SANS,
    fontWeight: 600,
    fontSize: "var(--fs-label, 12px)",
    lineHeight: "var(--lh-label, 16px)",
    letterSpacing: 0,
    color: C.forest,
  },
  heading1: { fontFamily: "'Newsreader', 'Iowan Old Style', Georgia, serif", fontWeight: 400, fontSize: "var(--fs-h1, 42px)", lineHeight: "var(--lh-h1, 48px)", letterSpacing: "-0.02em", color: C.ink },
  metaLabel: {
    fontFamily: SANS,
    fontWeight: 600,
    fontSize: "var(--fs-sec, 14px)",
    lineHeight: "var(--lh-sec, 20px)",
    letterSpacing: 0,
    color: "rgba(var(--ink-rgb),var(--muted-a, 0.42))",
  },
  storyMetaLabel: {
    fontFamily: SANS,
    fontWeight: 500,
    fontSize: "var(--fs-body, 18px)",
    lineHeight: "var(--lh-body, 16px)",
    letterSpacing: 0,
    color: "rgba(var(--ink-rgb),var(--muted-a, 0.42))",
  },
  metaValue: { fontFamily: SANS, fontWeight: 400, fontSize: "var(--fs-sec, 16px)", lineHeight: "var(--lh-sec, 22px)", color: C.ink },
  muted: { fontFamily: SANS, fontWeight: 400, fontSize: "var(--fs-sec, 13px)", lineHeight: "var(--lh-sec, 18px)", color: "rgba(var(--ink-rgb),var(--muted-a, 0.45))" },
  heading2: {
    fontFamily: SANS,
    fontWeight: 400,
    fontSize: "var(--fs-h3, 24px)",
    lineHeight: "var(--lh-h3, 34px)",
    letterSpacing: "0.26px",
    color: C.ink,
  },
  body: { fontFamily: SANS, fontWeight: 400, fontSize: "var(--fs-body, 18px)", lineHeight: "var(--lh-body, 32px)", color: C.ink },
  intro: { fontFamily: SANS, fontWeight: 400, fontSize: "var(--fs-body, 18px)", lineHeight: "var(--lh-body, 28px)", color: C.ink },
} satisfies Record<string, CSSProperties>;

const MapBlock = ({ title, paragraphs, children, subgrid }: { title: string; paragraphs: string[]; children: ReactNode; subgrid?: boolean }) => (
  <div
    className={subgrid ? "w-full max-md:mb-10" : "flex flex-col items-center w-full"}
    // two blocks side by side share their rows, so both pictures start at the same height whatever the text above them
    style={subgrid ? { display: "grid", gridRow: "span 2", gridTemplateRows: "subgrid", rowGap: 20, justifyItems: "center" } : { gap: 20 }}
  >
    <div className="flex flex-col items-center" style={{ gap: 12, maxWidth: 570 }}>
      <h3 className="m-0" style={{ fontFamily: "'Newsreader', 'Iowan Old Style', Georgia, serif", fontWeight: 400, fontSize: "var(--fs-h1, 34px)", lineHeight: "var(--lh-h1, 40px)", letterSpacing: "-0.02em", color: C.ink }}>
        <BlurWords>{title}</BlurWords>
      </h3>
      {paragraphs.map((t) => (
        <P key={t} style={{ lineHeight: "28px" }}>
          {t}
        </P>
      ))}
    </div>
    {children}
  </div>
);

const P = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <p className="m-0" style={{ ...T.body, ...style }}>
    {revealText(children)}
  </p>
);
const B = ({ children }: { children: ReactNode }) => <strong style={{ fontWeight: 700 }}>{children}</strong>;
const SDD_GREEN = "#2d4a36";

function MethodRow({
  label,
  labelWeight = 400,
  inverted,
  children,
}: {
  label: string;
  labelWeight?: 400 | 700;
  inverted?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`method-row flex items-center justify-center max-w-full${inverted ? " method-row-inverted" : ""}`}
      style={{
        gap: 10,
        flexWrap: "wrap",
        width: inverted ? "100%" : undefined,
        boxSizing: "border-box",
        padding: inverted ? 20 : 0,
        borderRadius: inverted ? 10 : 0,
        background: inverted ? SDD_GREEN : undefined,
      }}
    >
      <span
        className="method-row-label shrink-0 whitespace-nowrap"
        style={{
          background: inverted ? SDD_GREEN : "rgba(45, 74, 54, 0.6)",
          color: "#fff",
          fontFamily: SANS,
          fontWeight: labelWeight,
          fontSize: "var(--fs-body, 18px)",
          lineHeight: "var(--lh-body, 28px)",
          padding: "6px 10px",
          borderRadius: 10,
        }}
      >
        {label}
      </span>
      <p
        className="method-row-text m-0 text-left min-w-0"
        style={{
          ...T.body,
          lineHeight: "28px",
          width: 570,
          maxWidth: "100%",
          flex: "1 1 280px",
          color: inverted ? "#fff" : C.ink,
        }}
      >
        {children}
      </p>
    </div>
  );
}

const H1 = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <h2 className="m-0" style={{ ...T.heading1, ...style }}>
    <BlurWords>{children}</BlurWords>
  </h2>
);
const H2 = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <h3 className="m-0" style={{ ...T.heading2, fontWeight: 700, ...style }}>
    <BlurWords>{children}</BlurWords>
  </h3>
);

function Tag({ children, color }: { children: ReactNode; color: string }) {
  return (
    <span
      className="whitespace-nowrap"
      style={{
        background: C.cream,
        color,
        fontFamily: SANS,
        fontWeight: 400,
        fontSize: "var(--fs-sec, 16px)",
        lineHeight: "var(--lh-sec, 18px)",
        padding: "4px 12px",
        borderRadius: 999,
      }}
    >
      {typeof children === "string" ? <TypeIn text={children} /> : children}
    </span>
  );
}

function Chip({ children, bold = false }: { children: ReactNode; bold?: boolean }) {
  return (
    <span
      className="whitespace-nowrap inline-flex flex-col items-center"
      style={{
        background: "#fff",
        color: "#000",
        fontFamily: SANS,
        fontWeight: bold ? 700 : 400,
        fontSize: "var(--fs-sec, 16px)",
        lineHeight: "var(--lh-sec, 18px)",
        padding: "4px 12px",
        borderRadius: 999,
        filter: "drop-shadow(0px 0px 2.5px rgba(0,0,0,0.1))",
      }}
    >
      {children}
      {/* Invisible bold copy reserves the bold width so chips don't shift when they turn bold */}
      <span aria-hidden style={{ fontWeight: 700, height: 0, overflow: "hidden", visibility: "hidden" }}>
        {children}
      </span>
    </span>
  );
}

// Renders text where **keyword** segments turn bold when `bold` is true, without changing their width.
function KeywordText({ text, bold }: { text: string; bold: boolean }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
        i % 2 === 0 ? (
          <LensDrift key={i} text={part} />
        ) : (
          <span key={i} className="whitespace-nowrap inline-flex flex-col align-top" style={{ fontWeight: bold ? 700 : 400 }}>
            {part}
            <span aria-hidden style={{ fontWeight: 700, height: 0, overflow: "hidden", visibility: "hidden" }}>
              {part}
            </span>
          </span>
        ),
      )}
    </>
  );
}

function Mark({ n, style }: { n: number; style?: CSSProperties }) {
  return (
    <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: "var(--fs-lead, 20px)", lineHeight: "var(--lh-lead, 30px)", color: C.ink, ...style }}>[{n}]</span>
  );
}

function SceneCopy({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-[20px]">{children}</div>;
}

function SceneStep({ n, active, children }: { n: number; active: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-[8px]" style={{ color: active ? C.ink : STEP_DIM, transition: "color 280ms ease" }}>
      <Mark n={n} style={{ color: "inherit" }} />
      {children}
    </div>
  );
}

function ProblemLikeScene({
  left,
  count,
  renderStep,
}: {
  left: ReactNode;
  count: number;
  renderStep: (index: number, active: boolean) => ReactNode;
}) {
  return (
    <div className="w-full flex justify-center">
      <div className="w-full" style={{ maxWidth: SCENE_MAX }}>
        <StepScrollScene gap={20} endOffset={11} left={left} count={count} renderStep={renderStep} />
      </div>
    </div>
  );
}

function MetaCell({
  label,
  children,
  labelStyle,
  gap = 6,
}: {
  label: string;
  children: ReactNode;
  labelStyle?: CSSProperties;
  gap?: number;
}) {
  return (
    <div className="flex flex-col min-w-0" style={{ gap }}>
      <p className="m-0" style={labelStyle ?? T.metaLabel}>
        <TypeIn text={label} />
      </p>
      {children}
    </div>
  );
}

function VisualSlot({ label, minHeight = 360 }: { label: string; minHeight?: number }) {
  return (
    <div
      className="w-full flex items-center justify-center text-center"
      style={{ minHeight, background: C.sand, borderRadius: 15, padding: 24 }}
    >
      <p className="m-0" style={{ ...T.muted, maxWidth: 420 }}>
        {label}
      </p>
    </div>
  );
}

const TAG_COLORS = [C.ink, C.forest];

const FINDING_STEPS = [
  "Generated code hides architectural violations. Engineers inspect it line by line to find them.",
  "Context stays trapped in private chats. Reviewers cannot see the why behind a decision, so reviews turn into skimming.",
  "Short prompts let agents guess. Exhaustive prompts take too long to write, so agents make unauthorized decisions in the gaps.",
];

const LOREM_SHORT = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";
const LOREM_LONG =
  "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.";

// The tasks and follow-up questions from the in-class test (Stage 2).
const CLASS_TEST_QUESTIONS: TestQuestion[] = [
  {
    task: "Pick one must-review item. How could you tell your attention was needed there?",
    looksFor: "The user finds which item to review, and understands what marks it as must review.",
    followUps: ["How easy or difficult was it to find the must-review item? Elaborate."],
  },
  {
    task: "Imagine you want to view the spec. How do you do that?",
    looksFor: "The user sees the spec window in the middle, hovers over it and clicks Open spec.",
    followUps: [
      "Could you tell that the source of the spec is contained in the middle?",
      "What did you expect to see inside that section? Did you find it?",
    ],
  },
  {
    task: "Say you want to skim the review and get straight to the issues that must be approved before exporting.",
    looksFor: "The user finds the must-review button in the right nav bar.",
    followUps: [
      "Were there any points of confusion here?",
      "Did it feel obvious when you found this button?",
      "The AI flags parts of your spec, but it also found parts that were good to go. How confident does that make you feel?",
    ],
  },
];

// The two scenarios from the symposium, as they are written on the live prototype's test page.
const SYMPOSIUM_SCENARIOS: TestScenario[] = [
  {
    title: "Sign-in for an existing app",
    summary: "You are adding sign-in to the Repair Tracker mobile app. Check the spec before an agent builds it.",
    tasks: [
      "Open an item that blocks export.",
      "Read the AI’s reasoning. If you disagree, reject it.",
      "Reply to the AI and say why.",
      "Read its new answer. Approve it when you are happy.",
    ],
  },
  {
    title: "Understand the review list",
    summary: "You have a spec with several items to check. See how the review list sorts them.",
    tasks: [
      "Find the Review list on the spec map.",
      "Look at To approve, then Review later. Tell me what you think each one means.",
      "Find Decided by rule. Tell me what you think it means.",
      "Open an item there. Tell me whether it looks right, and why.",
    ],
  },
];

// The three rounds of testing. Stage 1 is from the two usability test reports; stage 2 is the in-class test; stage 3 is still placeholder copy until the real results go in.
const TEST_STAGES: { stage: string; context: string; title: string; paragraphs: string[]; reports?: { title: string; src: string }[]; questions?: TestQuestion[]; scenarios?: TestScenario[] }[] = [
  {
    stage: "Stage 1",
    context: "Before the high-fidelity screens",
    title: "Two participants",
    paragraphs: [
      "Before I built the high-fidelity screens, I tested a clickable Figma prototype with two engineers, one session each on Zoom.",
      "Both read the colour map correctly. Both had trouble working out what was what, partly because the prototype was low fidelity.",
      "I asked them to rate “I would trust a spec that came out of this tool.” One gave 4 out of 5, the other gave 2.",
      "One said they would not use it. The screens made it hard to tell what the tool was giving them.",
    ],
    reports: [
      { title: "Test report 1", src: report1 },
      { title: "Test report 2", src: report2 },
    ],
  },
  {
    stage: "Stage 2",
    context: "Revalidating the high-fidelity screens",
    title: "In-class testing",
    paragraphs: [
      "I built the high-fidelity screens right after Stage 1. In Stage 2, I tested them in class to check the work I did after the first test.",
      "Four people tested the new interface: Willow, Dia, Tushita and David. All four completed the tasks, a 100% success rate.",
      "The feedback was minor. David suggested a larger font size. I also fixed a prototype bug where a task item needed two clicks to open.",
    ],
    questions: CLASS_TEST_QUESTIONS,
  },
  {
    stage: "Stage 3",
    context: "The final version, at the symposium on November 23",
    title: "Twelve stakeholders",
    paragraphs: [
      "Twelve stakeholders from one technology company came to the critique: engineers at every level, from junior developers to principal engineers, plus data analysts and scientists.",
      "They tested the final version at my table. Two people shared each monitor and thought out loud while I stayed quiet and watched. I gave them two scenarios, each with its own tasks, took notes on how they exported the spec, and recorded their feedback.",
      "Many said it was the first time they had seen the anatomy of a specification. They told me to take the work further.",
    ],
    scenarios: SYMPOSIUM_SCENARIOS,
  },
];

const IDEAS: { id: IdeaId; title: string; boldAt: number; chips: string[]; body: string }[] = [
  {
    id: "compiler",
    title: "Context compiler",
    boldAt: 0.41, // handle has passed the Context Compiler box in the flowchart
    chips: ["Gaps", "Context", "Dependencies"],
    body: "It reads the spec against the repo’s **patterns**, **tech stack** and **dependencies**, finds what the spec leaves out, and drafts a suggested line for each **gap**.",
  },
  {
    id: "gating",
    title: "Assumption gating",
    boldAt: 0.69, // handle has passed Approve Lines and Review Panel in the flowchart
    chips: ["Assumptions", "Approval", "Traceability"],
    body: "It holds the handoff until an engineer **approves** the lines that matter. **Blocking** lines must be **approved**; optional ones travel on, labelled **Still open**.",
  },
];

const VERSION_1 = [
  { src: v1a, label: "1 · Spec input" },
  { src: v1b, label: "2 · Compiler result" },
  { src: v1c, label: "3 · Review plan" },
  { src: v1d, label: "4 · Assumption detail" },
  { src: v1e, label: "7 · Node view" },
];

// The screens I made after the first user test: the spec map with a part opened beside it.
const VERSION_2 = [
  { src: v2a, label: "8 · Spec map" },
  { src: v2b, label: "8b · Side open · Goals & Context" },
  { src: v2c, label: "8c · Side open · Edge Cases" },
  { src: v2d, label: "8d · Side open · Decisions & Assumptions" },
  { src: v2e, label: "8e · Spec map, plan approved" },
];

// The five screens from the first user test (Figma: "Screens used in 1st user test"). The last one is the spec map with the
// export preview opened on top of it.
const USER_TEST_SCREENS = [
  { src: ut1, label: "01 · Enter the spec" },
  { src: ut2, label: "02 · Spec map" },
  { src: ut3, label: "03 · Part · Goals & Context" },
  { src: ut4, label: "04 · Part · Acceptance Criteria & Verification" },
  { src: ut5, label: "05 · Spec map, with the export to Copilot open" },
];

// Photos from the final symposium, in the order they show. Photo 7 is left out.
const SYMPOSIUM_PHOTOS = [
  { src: sym6, alt: "A photo from the final symposium", w: 2000, h: 1500 },
  { src: sym5, alt: "A photo from the final symposium", w: 2000, h: 1500 },
  { src: sym1, alt: "A photo from the final symposium", w: 1500, h: 2000 },
  { src: sym3, alt: "A photo from the final symposium", w: 1500, h: 2000 },
  { src: sym2, alt: "A photo from the final symposium", w: 1500, h: 2000 },
  { src: sym8, alt: "A photo from the final symposium", w: 2000, h: 2000 },
  { src: sym9, alt: "A photo from the final symposium", w: 2000, h: 1500 },
  { src: sym10, alt: "A photo from the final symposium", w: 2000, h: 1500 },
  { src: sym4, alt: "A photo from the final symposium", w: 2000, h: 1500 },
];

const PROGRESS_SECTIONS: { label: string; short: string; group: "story" | "research"; focus: number[] }[] = [
  { label: "Intro", short: "Intro", group: "story", focus: [0] },
  { label: "The problem", short: "Problem", group: "story", focus: [1] },
  { label: "So what's the issue?", short: "Issue", group: "story", focus: [2] },
  { label: "What I found", short: "Found", group: "story", focus: [3] },
  { label: "What I developed", short: "Made", group: "story", focus: [4] },
  { label: "Screens", short: "Screens", group: "story", focus: [5] },
  { label: "Final symposium and conclusion", short: "Conclusion", group: "story", focus: [6] },
  { label: "Research", short: "Research", group: "research", focus: [7, 8] },
  { label: "Ideas", short: "Ideas", group: "research", focus: [9] },
  { label: "Approach", short: "Approach", group: "research", focus: [10] },
  { label: "Testing", short: "Testing", group: "research", focus: [11, 12] },
];

function SpecTrimProgressBar({ dark }: { dark: boolean }) {
  const { focused, focusOn } = useContext(FocusCtx);
  const active = Math.max(0, PROGRESS_SECTIONS.findIndex((s) => s.focus.includes(focused)));

  const jumpTo = (i: number) => {
    const target = PROGRESS_SECTIONS[i].focus[0];
    const el = document.querySelector<HTMLElement>(`[data-focus-section="${target}"]`);
    if (!el) return;
    focusOn(target);
    const chrome = NAV_H + PROGRESS_BAR_HEIGHT;
    const visible = window.innerHeight - chrome;
    const r = el.getBoundingClientRect();
    const offset = r.height < visible ? chrome + (visible - r.height) / 2 : chrome + 24;
    window.scrollTo({ top: Math.max(0, window.scrollY + r.top - offset), behavior: "smooth" });
  };

  return (
    <SectionProgressBar
      items={PROGRESS_SECTIONS.map((s) => ({ label: s.label, short: s.short, group: s.group, focus: s.focus }))}
      activeIndex={active}
      onSelect={jumpTo}
      offsetTop={NAV_H}
      dark={dark}
    />
  );
}

const HERO_DESC = "SpecTrim catches missing context before an AI agent writes code.";

export function SpecTrimCaseStudy() {
  const tags = PROJECTS.find((p) => p.slug === "spectrim")?.tags ?? [];

  // The concept section dissolves the whole screen to dark and back. The fixed nav and section
  // bar follow, so everything reads as dark mode while the section is the main thing on screen.
  const [dark, setDark] = useState(false);
  const [ecoDone, setEcoDone] = useState(false);
  useEffect(() => {
    const check = () => {
      const band = document.querySelector<HTMLElement>('[data-focus-section="5"]');
      if (!band) return;
      const r = band.getBoundingClientRect();
      const vh = window.innerHeight;
      // in once the section's top reaches the upper third; out as its end rises, before the next section arrives
      setDark(r.top < vh * 0.3 && r.bottom > vh * 0.8);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);


  return (
    <div className="min-h-screen" style={{ fontFamily: SANS, color: C.ink, background: "var(--page)", overflowX: "clip" }}>
      {/* the dark screen: fades in and out behind the content */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{ background: "#0b0c0e", opacity: dark ? 1 : 0, transition: "opacity 500ms ease", zIndex: 0 }}
      />
      <EdgeGlyphs hidden={dark} interactive />
      <SiteNav current="work" dark={dark} />

      <SectionFocusProvider>
        <motion.main
          className="case-main spec-left mx-auto w-full flex flex-col"
          style={{
            maxWidth: 1440,
            padding: `${NAV_H + PROGRESS_BAR_HEIGHT + 128}px 80px 40vh`,
            boxSizing: "border-box",
            gap: 200,
            position: "relative",
            zIndex: 1,
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          <div className="case-gap flex flex-col w-full" style={{ gap: 200 }}>
            <Focus as="header" index={0} className="flex flex-col gap-[40px] items-start w-full">
              <CaseHero bg={herosBg} shot={herosShot} shotAlt="SpecTrim spec map with the review list" glyph="#c9f2dc" bgRotate={180}>
                <h1
                  className="m-0"
                  style={{
                    fontFamily: "'Newsreader', 'Iowan Old Style', Georgia, serif",
                    fontWeight: 700,
                    fontSize: "var(--fs-display, 64px)",
                    lineHeight: "var(--lh-display, 66px)",
                    letterSpacing: "-0.02em",
                    color: "#fff",
                    maxWidth: 720,
                  }}
                >
                  <TypeIn text="SpecTrim" blur />
                </h1>
                <p className="m-0" style={{ fontFamily: SANS, fontSize: "var(--fs-body, 18px)", lineHeight: "var(--lh-body, 32px)", color: "#fff", maxWidth: 720 }}>
                  <TypeIn text={HERO_DESC} />
                </p>
                <div className="flex gap-[8px] items-start flex-wrap">
                  {tags.map((tag, i) => (
<HeroPill key={tag}>{tag}</HeroPill>
))}
                </div>
                            </CaseHero>

              <div className="grid w-full items-start max-lg:grid-cols-1" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 20 }}>
                <div className="flex flex-col gap-[20px] min-w-0">
                  <p className="m-0" style={{ fontFamily: SANS, fontWeight: 500, fontSize: "var(--fs-h3, 28px)", lineHeight: "var(--lh-h3, 36px)", color: C.ink }}>
                    <TypeIn text="A map of your spec, and where the AI needs you." />
                  </p>
                  <p className="m-0" style={T.intro}>
                    <TypeIn text="SpecTrim turns a specification into a spec map. It shows what a spec is made of and which parts can go wrong, what the AI has already covered, and the high-stakes areas where it needs your input before an agent builds." />
                  </p>
                </div>

                <div className="halo-soft flex flex-col gap-[20px] min-w-0">
                  <div className="grid w-full items-start" style={{ gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 20 }}>
                    <MetaCell label="Role" labelStyle={T.storyMetaLabel} gap={10}>
                      <p className="m-0" style={T.metaValue}>
                        <TypeIn text="Sole designer" />
                      </p>
                      <p className="m-0" style={T.muted}>
                        <TypeIn text="Research to prototype" />
                      </p>
                    </MetaCell>
                    <MetaCell label="Duration" labelStyle={T.storyMetaLabel} gap={10}>
                      <p className="m-0" style={T.metaValue}>
                        <TypeIn text="Aug 20, 2026 to Nov 30, 2026" />
                      </p>
                    </MetaCell>
                    <MetaCell label="Course" labelStyle={T.storyMetaLabel} gap={10}>
                      <p className="m-0" style={T.metaValue}>
                        <TypeIn text="NC State GD 503" />
                      </p>
                      <p className="m-0" style={T.muted}>
                        <TypeIn text="Brief from a US tech and consulting company" />
                      </p>
                    </MetaCell>
                  </div>
                  <MetaCell label="Tools" labelStyle={T.storyMetaLabel} gap={10}>
                    <div className="flex gap-[8px] items-start flex-wrap">
                      {["Claude", "Cursor", "Figma"].map((tool, i) => (
                        <Tag key={tool} color={TAG_COLORS[i % TAG_COLORS.length]}>
                          {tool}
                        </Tag>
                      ))}
                    </div>
                  </MetaCell>
                </div>
              </div>
            </Focus>

            <Focus as="section" index={1} className="flex flex-col items-center w-full" style={{ gap: 40 }}>
              <div className="flex flex-col items-center w-full text-center" style={{ gap: 10 }}>
                <H1>What is specification-driven development AKA SDD?</H1>
                <H2>The spec is the source of truth, and the AI builds from it.</H2>
              </div>
              <div
                className="method-card flex flex-col items-center w-full"
                style={{
                  maxWidth: 912,
                  gap: 20,
                  padding: "20px 0",
                  background: "var(--card)", // white in light mode
                  borderRadius: 10,
                  boxShadow: "0 0 20px rgba(0, 0, 0, 0.1)",
                }}
              >
                <MethodRow label="specification-driven development" labelWeight={700} inverted>
                  you <B>write down what</B> the <B>software should do</B>, <B>how it should work</B> and{" "}
                  <B>what the tasks are</B>, and an <B>AI agent builds</B> from that.
                </MethodRow>
                <MethodRow label="Traditional Development">
                  relies on <B>engineers filling the gaps</B> with <B>judgment</B> and <B>conversation</B>.
                </MethodRow>
                <MethodRow label="Vibe Coding">
                  <B>leaves the intent</B> in a chat, where the <B>AI’s assumptions stay invisible</B>.
                </MethodRow>
              </div>
            </Focus>

            <Focus as="section" index={2} className="flex flex-col items-center w-full text-center" style={{ gap: 20 }}>
              <H1>So what’s the issue?</H1>
              <div className="flex flex-col items-center w-full" style={{ gap: 12, maxWidth: 800 }}>
                <P style={{ fontSize: "var(--fs-h3, 24px)", lineHeight: "var(--lh-h3, 34px)" }}>
                  <B>SDD only works if the specification is complete, which they rarely are.</B>
                </P>
                <P style={{ fontSize: "var(--fs-body, 18px)", lineHeight: "var(--lh-body, 28px)" }}>
                  Our project sponsor, a large US-based IT and technology consulting company, asked us to find a way to make SDD an effective method for coding.
                </P>
                <P style={{ fontSize: "var(--fs-body, 18px)", lineHeight: "var(--lh-body, 28px)" }}>
                  So AI agents don’t fill the gaps with assumptions nobody can see.
                </P>
              </div>
            </Focus>

            <Focus as="section" index={3} className="w-full">
              <ProblemLikeScene
                left={
                  <SceneCopy>
                    <H1>What I found</H1>
                    <p className="m-0" style={{ ...T.body, lineHeight: "var(--lh-body, 28px)" }}>
                      <LensDrift text="Missing context, detected before code is generated." />
                    </p>
                    <p className="m-0" style={{ ...T.body, lineHeight: "var(--lh-body, 28px)" }}>
                      <LensDrift text="These problems matter most to senior software engineers, so they are who I designed for. Interviews pointed to three." />
                    </p>
                  </SceneCopy>
                }
                count={FINDING_STEPS.length}
                renderStep={(i, active) => (
                  <SceneStep n={i + 1} active={active}>
                    <P style={{ fontWeight: active ? 700 : 400, color: "inherit", lineHeight: "var(--lh-body, 28px)" }}>
                      <LensDrift text={FINDING_STEPS[i]} />
                    </P>
                  </SceneStep>
                )}
              />
            </Focus>

            <Focus index={4} className="w-full">
              <SddLifecycleCompare>
                {(t: number, link: IdeaLink) => (
                <>
                <H1>What I developed</H1>
                <div className="sdd-ideas grid w-full text-left max-md:grid-cols-1" style={{ gridTemplateColumns: "1fr 1fr", gap: 40 }}>
                  {IDEAS.map((idea) => {
                    const dim = link.focus !== null && link.focus !== idea.id;
                    const on = link.focus === idea.id;
                    return (
                      <div
                        key={idea.title}
                        role="button"
                        tabIndex={0}
                        aria-pressed={on}
                        aria-label={`${idea.title}: trace it in the flowchart`}
                        className="flex flex-col items-start cursor-pointer"
                        style={{ gap: 12, opacity: dim ? 0.45 : 1, transition: "opacity .2s", outline: "none" }}
                        onPointerEnter={(e) => e.pointerType !== "touch" && link.hover(idea.id)}
                        onPointerLeave={(e) => e.pointerType !== "touch" && link.hover(null)}
                        onFocus={(e) => e.currentTarget.matches(":focus-visible") && link.hover(idea.id)}
                        onBlur={() => link.hover(null)}
                        onClick={() => link.toggle(idea.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            link.toggle(idea.id);
                          }
                        }}
                      >
                        <p className="m-0" style={{ fontFamily: SANS, fontWeight: 500, fontSize: "var(--fs-body, 18px)", lineHeight: "var(--lh-body, 24px)", color: on ? IDEA_COLOR[idea.id] : C.ink, transition: "color .2s" }}>
                          <LensDrift text={idea.title} />
                        </p>
                        <div className="flex gap-[8px] items-start flex-wrap">
                          {idea.chips.map((chip) => (
                            <Chip key={chip} bold={t >= idea.boldAt}>
                              {chip}
                            </Chip>
                          ))}
                        </div>
                        <p className="m-0" style={{ ...T.intro, lineHeight: "var(--lh-body, 26px)" }}>
                          <KeywordText text={idea.body} bold={t >= idea.boldAt} />
                        </p>
                      </div>
                    );
                  })}
                </div>
                </>
                )}
              </SddLifecycleCompare>
            </Focus>

            {/* the concept story: the screen dissolves to dark for it, then back */}
            <Focus
              index={5}
              className="flex flex-col items-center text-center"
              style={{ gap: 40, padding: "100px 0" }}
            >
              <div
                className="flex flex-col items-center w-full"
                style={{
                  gap: 40,
                  maxWidth: 1120,
                  opacity: dark ? 1 : 0,
                  transition: "opacity 500ms ease",
                }}
              >
                <H1 style={{ color: "#fff" }}>Developing high fidelity concept</H1>
                <ConceptScrollStory />
                <div className="w-full" style={{ marginTop: 100 }}>
                  <ScreensGallery />
                </div>
              </div>
            </Focus>

            <Focus as="section" index={6} className="flex flex-col items-center w-full text-center" style={{ gap: 20 }}>
              <H1>Final symposium and conclusion</H1>
              <div className="flex flex-col items-center" style={{ gap: 20, maxWidth: 640 }}>
                <P style={{ lineHeight: "var(--lh-body, 28px)" }}>
                  I built a full interactive presentation that stakeholders could use themselves. At my table, two monitors let them go
                  through it. Each presentation had two scenarios, and each scenario had its own set of tasks.
                </P>
                <P style={{ lineHeight: "var(--lh-body, 28px)" }}>
                  I took notes on how they did and ran the user test right there. The feedback was great. Many said it was the first
                  time they had seen the anatomy of a specification.
                </P>
                <P style={{ lineHeight: "var(--lh-body, 28px)" }}>
                  They told me to take this work further, and even to build it into a full tool and launch it on my own. They loved
                  seeing what a specification could look like.
                </P>
              </div>
              <div className="w-full" style={{ maxWidth: 880, marginTop: 20 }}>
                <PhotoGallery photos={SYMPOSIUM_PHOTOS} label="Photos from the final symposium" />
              </div>
            </Focus>
          </div>

          <Focus as="section" index={7} className="flex flex-col items-center w-full text-center" style={{ gap: 20 }}>
            <H1>How I got from the brief to these screens</H1>
            <P style={{ lineHeight: "var(--lh-body, 28px)", maxWidth: 570 }}>Optional reading: the research, the maps, the flows, and the tests so far.</P>
          </Focus>

          <section className="case-gap flex flex-col w-full" style={{ gap: 200 }}>
            <Focus index={8} className="flex flex-col items-center w-full text-center" style={{ gap: 40 }}>
              <div className="flex flex-col items-center" style={{ gap: 20, maxWidth: 570 }}>
                <H1>Research</H1>
                <H2>Six interviews, four clusters of pain.</H2>
                <P style={{ lineHeight: "var(--lh-body, 28px)" }}>
                  I had never heard of SDD, so I started with its lifecycle, then interviewed 6 engineers, from a junior engineer
                  to a director. I cited 30 excerpts from those interviews and sorted them into four clusters of pain. Two of the
                  clusters are what I built my ideas on.
                </P>
              </div>
              <PainClusters />

              <div className="flex flex-col items-center" style={{ gap: 20, maxWidth: 570 }}>
                <H2>What it all came down to.</H2>
                <P style={{ lineHeight: "var(--lh-body, 28px)" }}>
                  Engineers need a way to ground AI tools in their team’s rules and context, and to check generated code against
                  their architecture.
                </P>
                <P style={{ lineHeight: "var(--lh-body, 28px)" }}>
                  Today, short prompts let agents guess in the gaps, and context trapped in private chats leaves reviewers
                  skimming.
                </P>
              </div>

              <div className="flex flex-col items-center w-full" style={{ gap: 20 }}>
                <MindMapTour caption="The research mind map, with the counter-evidence cards at the bottom." />
              </div>
            </Focus>

            <Focus index={9} className="flex flex-col items-center w-full text-center" style={{ gap: 40 }}>
              <H1>From problem to ideas</H1>
              <ProblemDeck />

              <MapBlock
                title="User journey"
                paragraphs={[
                  "Mapped the actions, needs, pain points and gain points of a senior software engineer’s workflow.",
                ]}
              >
                <JourneyTour />
              </MapBlock>
              <div className="grid w-full max-md:grid-cols-1" style={{ gridTemplateColumns: "1fr 1fr", gridTemplateRows: "auto auto", columnGap: 40, rowGap: 0 }}>
                <MapBlock
                  subgrid
                  title="Ecosystem map"
                  paragraphs={[
                    "Showed the tools, people, processes and props around each stage of specification-driven development, and where my idea sits in that lifecycle.",
                  ]}
                >
                  <EcosystemTour onDone={() => setEcoDone(true)} />
                </MapBlock>
                <MapBlock
                  subgrid
                  title="Stakeholder map"
                  paragraphs={[
                    "Showed why I focused on senior engineers: they run spec development, while principals hand it down and juniors don’t call the shots.",
                  ]}
                >
                  <StakeholderTour ready={ecoDone} />
                </MapBlock>
              </div>
              <P style={{ lineHeight: "var(--lh-body, 28px)", maxWidth: 570 }}>
                Together, these maps, built on primary and secondary data, gave my problem statement weight.
              </P>
            </Focus>

            <Focus index={10} className="flex flex-col items-center w-full text-center" style={{ gap: 40 }}>
              <div className="flex flex-col items-center" style={{ gap: 20, maxWidth: 570 }}>
                <H1>Design approach</H1>
                <H2>Fitting the idea into the SDD lifecycle.</H2>
                <P style={{ lineHeight: "var(--lh-body, 28px)" }}>
                  I simplified the standard lifecycle, then placed the context compiler and the approval gate inside it.
                </P>
              </div>
              <ExpandableImage
                src={lifecycle}
                alt="SDD lifecycle with the context compiler and the assumption gate"
                width={3600}
                height={671}
                trim={{ l: 62, t: 62, r: 63, b: 63 }}
                caption="The SDD lifecycle with the compiler and the gate."
              />

              <div className="flex flex-col items-center" style={{ gap: 20, maxWidth: 570 }}>
                <H2>Several user flows, one final.</H2>
                <P style={{ lineHeight: "var(--lh-body, 28px)" }}>
                  The last flow is the one the prototype follows, and it moved the gate to sit right after the compiler, before
                  design.
                </P>
              </div>
              <ExpandableImage
                src={userFlow}
                svgSrc={userFlowSvg}
                alt="User flow: the prototype as it is now (Review list model, Version 23)"
                width={3163}
                height={2233}
                caption="The final user flow."
              />

              <div className="flex flex-col items-center" style={{ gap: 20, maxWidth: 570 }}>
                <H2>From version 1 to the version I tested, and after.</H2>
                <P style={{ lineHeight: "var(--lh-body, 28px)" }}>
                  The first iteration of the interface showed the process one step at a time. This process was deemed too jarring.
                </P>
                <P style={{ lineHeight: "var(--lh-body, 28px)" }}>
                  This led me to creating the spec map. The spec map viewed the whole spec in one place and made visible everything
                  that the spec contained. These are the five screens I used in my first user test.
                </P>
                <P style={{ lineHeight: "var(--lh-body, 28px)" }}>
                  After the test, I made a new set of screens.
                </P>
              </div>
              <div className="grid w-full max-md:grid-cols-1" style={{ gridTemplateColumns: "1fr 1fr", gap: 20, alignItems: "start" }}>
                <VersionPreview
                  title="Version 1: the core flow"
                  caption="Version 1: the core flow"
                  screens={VERSION_1}
                  thumbIndex={0}
                />
                <VersionPreview
                  title="The version I tested"
                  caption="The version I tested: five screens from the first user test"
                  screens={USER_TEST_SCREENS}
                  thumbIndex={0}
                />
                <div className="md:col-span-2 md:w-[calc(50%-10px)] md:justify-self-center w-full">
                  <VersionPreview
                    title="The screens after the test"
                    caption="The screens I created after the test"
                    screens={VERSION_2}
                    thumbIndex={0}
                  />
                </div>
              </div>
            </Focus>

            <Focus as="section" index={11} className="flex flex-col items-center w-full" style={{ gap: 56 }}>
              <div className="flex flex-col items-center text-center" style={{ gap: 20, maxWidth: 640 }}>
                <H1>Validating through iteration</H1>
                <P style={{ lineHeight: "var(--lh-body, 28px)" }}>
                  I tested SpecTrim in three stages, and each stage changed what I built next. {LOREM_SHORT}
                </P>
              </div>
              <div className="flex flex-col w-full" style={{ maxWidth: 960 }}>
                {TEST_STAGES.map((st, i) => (
                  <div
                    key={st.stage}
                    className="flex flex-wrap"
                    style={{ gap: "16px 56px", padding: "40px 0", borderTop: `1px solid ${C.line}`, borderBottom: i === TEST_STAGES.length - 1 ? `1px solid ${C.line}` : undefined }}
                  >
                    <div className="flex flex-col" style={{ flex: "0 0 220px", gap: 4 }}>
                      <p className="m-0" style={{ ...T.body, fontWeight: 600, color: C.forest }}>{st.stage}</p>
                      <p className="m-0" style={T.muted}>{st.context}</p>
                    </div>
                    <div className="flex flex-col min-w-0" style={{ flex: "1 1 360px", gap: 20 }}>
                      <H2>{st.title}</H2>
                      {st.paragraphs.map((t, k) => (
                        <P key={k} style={{ lineHeight: "var(--lh-body, 28px)" }}>{t}</P>
                      ))}
                      {st.questions && <QuestionsButton title="The questions I asked" questions={st.questions} />}
                      {st.scenarios && <ScenariosButton title="The tasks I gave them" scenarios={st.scenarios} />}
                      {st.reports && (
                        <div className="flex flex-col" style={{ gap: 12 }}>
                          {st.reports.map((r) => (
                            <ReportButton key={r.title} title={r.title} src={r.src} width={1920} height={4090} />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Focus>

            <Focus as="section" index={12} className="flex flex-col items-center w-full text-center" style={{ gap: 20 }}>
              <H1>Reflection</H1>
              <div className="flex flex-col items-center" style={{ gap: 20, maxWidth: 600 }}>
                <P style={{ lineHeight: "var(--lh-body, 28px)", textWrap: "pretty" }}>
                  My biggest takeaway is that we should take prompting and vibe coding much more seriously. We can build an exhaustive
                  specification document first.
                </P>
                <P style={{ lineHeight: "var(--lh-body, 28px)", textWrap: "pretty" }}>
                  When I started, I kept wondering what a specification looks like. There is no real answer, and that gap is what I
                  built for. Engineers know a spec should cover limits and scope, but it is never mapped out. You cannot see what is
                  missing, or where.
                </P>
                <P style={{ lineHeight: "var(--lh-body, 28px)", textWrap: "pretty" }}>
                  Specifications are nuanced. So how can we enter each section and still let a human decide what fits where, and how?
                  That is the question I took forward.
                </P>
                <P style={{ lineHeight: "var(--lh-body, 28px)", textWrap: "pretty" }}>
                  I loved reaching senior and principal engineers, hearing their pain points, and building a tool from them. I then
                  showed it to a crowd from junior developers to principal engineers, plus data analysts and scientists. Their
                  questions will help me design for engineers better.
                </P>
              </div>
            </Focus>
          </section>
        </motion.main>
        <SpecTrimProgressBar dark={dark} />
      </SectionFocusProvider>
      <SiteFooter />
    </div>
  );
}
