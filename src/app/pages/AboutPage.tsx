import { SiteFooter } from "../components/SiteFooter";
import { SiteNav } from "../components/SiteNav";
import type { CSSProperties } from "react";
import { useEffect } from "react";
import { motion } from "motion/react";
import { CoverFlow } from "../components/CoverFlow";
import { LINKEDIN_URL, RESUME_URL } from "../lib/links";
import { TypeInView } from "../components/TypeInView";
import { WorkStory } from "../components/WorkStory";
import { typeDuration } from "../components/TypeIn";
import type { FlowItem } from "../components/CoverFlow";

// Theme tokens (index.css): the original light colours, flipped in dark mode.
const FOREST = "var(--btn-bg)";
const CREAM = "var(--btn-fg)";
const INK = "var(--ink)";
const MUTED = "var(--ink-55)";
const SERIF = "'Newsreader', 'Iowan Old Style', Georgia, serif";
const SANS = "'Roboto', sans-serif";
const COND = "'Roboto Condensed', 'Roboto', sans-serif";


/* ------------------------------ content ------------------------------ */

const GLYPHS = ["q", "k", "r", "s"];

// The photos, in the order they fan out (01.webp, 02.webp, …). The carousel opens on the middle one, so the one of me
// standing on the cobbles in Savannah, with my hands in my pockets, is 06 of 11.
const PHOTO_FILES = import.meta.glob("@/assets/about/*.webp", { eager: true, import: "default", query: "?url" }) as Record<string, string>;
// where each one is cropped from (the cards are almost square, so the portrait ones lose some top and bottom)
const PHOTO_FOCUS = ["50% 50%", "50% 30%", "50% 40%", "50% 40%", "50% 50%", "50% 35%", "50% 55%", "50% 75%", "50% 60%", "50% 35%", "50% 60%"];
const GREY_FILES = import.meta.glob("@/assets/about/grey/*.webp", { eager: true, import: "default", query: "?url" }) as Record<string, string>;
const GREY = Object.keys(GREY_FILES).sort();
const PHOTOS: FlowItem[] = Object.keys(PHOTO_FILES)
  .sort()
  .map((k, i) => ({ src: PHOTO_FILES[k], greySrc: GREY_FILES[GREY[i]], label: `Photo ${i + 1} of Swatik`, focus: PHOTO_FOCUS[i] }));

const BIO =
  "I’m a UX designer who likes making complicated things feel obvious. For two years at Accenture I designed for Microsoft’s business group at XD Studio, and I’m now doing my Master of Graphic and Experience Design at NC State, where my work leans into AI tools and health data. I care most about the moment someone stops reading the interface and starts getting on with their task.";

/* ------------------------------ styles ------------------------------ */

const heading: CSSProperties = { fontFamily: SERIF, fontWeight: 400, fontSize: "var(--fs-h2, 36px)", lineHeight: "var(--lh-h2, 42px)", letterSpacing: "-0.02em", color: INK, textAlign: "center", margin: 0 };
const body: CSSProperties = { fontFamily: SANS, fontSize: "var(--fs-body, 17px)", lineHeight: "var(--lh-body, 30px)", color: INK, margin: 0 };
const button: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  boxSizing: "border-box",
  fontFamily: COND,
  fontWeight: 700,
  fontSize: "var(--fs-sec, 14px)",
  lineHeight: "var(--lh-sec, 24px)",
  letterSpacing: "1.12px",
  borderRadius: 4,
  padding: "10px 20px",
  cursor: "pointer",
  textDecoration: "none",
  border: `1px solid ${FOREST}`,
};

/* ------------------------------ pieces ------------------------------ */

const rand = (i: number, j: number) => {
  const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** The left corner, scattered the way the case-study cards scatter their glyphs: dense at the corner, thinning out as
 *  it spreads, with gaps, mixed characters and uneven strength. Positions are in glyph sizes (--g), so it scales. */
const scatter = (seed: number) => {
  const CELL = 1.1;
  const REACH_X = 13.5;
  const REACH_Y = 7.5;
  const cols = Math.ceil(REACH_X / CELL);
  const rows = Math.ceil(REACH_Y / CELL);
  const out: { x: number; y: number; glyph: string; alpha: number; far: boolean }[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = i * CELL;
      const y = j * CELL;
      // thins out mostly with depth: the top rows run nearly the full width, each row below holds fewer
      const down = Math.min(1, (y + 0.5) / REACH_Y);
      const across = Math.min(1, (x + 0.5) / REACH_X);
      const density = Math.pow(1 - down, 1.8) * (1 - 0.35 * across ** 1.4);
      if (density <= 0.02 || across > 1 - 0.7 * down) continue; // lower rows also stop short, clear of the photos
      if (rand(i * 3 + 1 + seed, j * 7 + 2 + seed) > Math.min(1, density * 1.6)) continue;
      out.push({
        x,
        y,
        glyph: GLYPHS[Math.floor(rand(j + 5 + seed, i + 9 + seed) * GLYPHS.length)],
        alpha: 0.45 + 0.55 * density * (0.7 + 0.3 * rand(i + 2 + seed, j + 4 + seed)),
        far: x > 5.5,
      });
    }
  }
  return out;
};
const LEFT_CELLS = scatter(0);
const RIGHT_CELLS = scatter(37); // same recipe, its own arrangement

function CornerGlyphs() {
  return (
    <div className="about-glyphs" aria-hidden>
      {(["left", "right"] as const).map((side) =>
        (side === "left" ? LEFT_CELLS : RIGHT_CELLS).map((c, k) => (
          <span
            key={side + k}
            className={`about-glyph about-glyph-scatter${c.far ? " about-glyph-far" : ""}`}
            style={{ [side]: `calc(var(--g) * ${c.x + 0.42})`, top: `calc(var(--g) * ${c.y})`, opacity: c.alpha }}
          >
            {c.glyph}
          </span>
        )),
      )}
    </div>
  );
}

/* ------------------------------ page ------------------------------ */

export function AboutPage() {

  // the photo flow takes sideways swipes without cancelling them (so page scrolling stays smooth); this keeps a sideways
  // swipe from also going back a page
  useEffect(() => {
    const root = document.documentElement;
    const prev = root.style.overscrollBehaviorX;
    root.style.overscrollBehaviorX = "none";
    return () => {
      root.style.overscrollBehaviorX = prev;
    };
  }, []);

  return (
    <div className="w-full" style={{ background: "var(--page)", color: INK, minHeight: "100vh", fontFamily: SANS }}>
      <SiteNav current="about" />

      {/* no card: the glyph rows sit on the page itself, in the top corners, and the photos fan out between them */}
      <div className="about-top">
        <CornerGlyphs />
        <h1 className="about-title" style={{ ...heading, fontWeight: 700 }}>
          <TypeInView text="Hey there!" />
        </h1>
        <div className="about-top-flow">
          <CoverFlow items={PHOTOS} axis="x" tone="dark" dots={false} greyBehind glass intro label="Photos of Swatik" style={{ width: "100%", height: "100%" }} />
        </div>
      </div>

      <motion.main
        className="about-main mx-auto w-full flex flex-col"
        style={{ maxWidth: 1440, padding: "96px 80px 160px", boxSizing: "border-box", gap: 96, position: "relative", zIndex: 1 }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <div className="about-column mx-auto w-full flex flex-col" style={{ maxWidth: 702, gap: 80 }}>
          <p className="about-bio" style={{ ...body, fontSize: "var(--fs-lead, 20px)", lineHeight: "var(--lh-lead, 32px)", textAlign: "center" }}><TypeInView text={BIO} start={typeDuration("Hey there!") - 100} />
          </p>
          <WorkStory />
          <section className="flex flex-col items-center" style={{ gap: 20 }} aria-labelledby="connect">
            <h2 id="connect" style={heading}>
              <TypeInView text="Let’s Connect!" />
            </h2>
            <div className="flex flex-wrap justify-center" style={{ gap: 12 }}>
              <a href={RESUME_URL} target="_blank" rel="noopener noreferrer" className="hover:opacity-85 transition-opacity" style={{ ...button, background: FOREST, color: CREAM }}>
                RESUME
              </a>
              <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className="hover:opacity-70 transition-opacity" style={{ ...button, background: "transparent", color: FOREST }}>
                LINKEDIN<span className="m-no-arrow"> ↗</span>
              </a>
            </div>
          </section>
        </div>
      </motion.main>
      <SiteFooter showAbout={false} />
    </div>
  );
}
