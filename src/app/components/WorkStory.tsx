import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import accenture from "@/assets/companies/accenture.webp";
import microsoft from "@/assets/companies/microsoft.webp";
import avanade from "@/assets/companies/avanade.svg";
import las from "@/assets/companies/las.png";
import museum from "@/assets/companies/museum-of-life-and-science.png";
import bathAndBodyWorks from "@/assets/companies/bath-and-body-works.png";
import usSteel from "@/assets/companies/us-steel.png";
import { useTheme } from "../lib/theme";
import { TypeInView } from "./TypeInView";
import { BlurWords, RiseIn } from "./BlurReveal";

/* The About page's work section, told as a line you scroll down:
   the places I have designed for (logos), then three chapters on a rail that fills as you read: NC State (now),
   Accenture (before), and the three agencies (earlier). The only controls are the NC State role toggles, and they look
   like toggles and really switch the text. Everything else is plain text, so nothing pretends to be a button.
   Cheap by design: text and logos rise in through one shared observer, and the rail only listens to scrolling while
   it is on screen. */

const FOREST = "var(--btn-bg)";
const CREAM = "var(--btn-fg)";
const INK = "var(--ink)";
const LINE = "var(--rule-14)";
const SERIF = "'Newsreader', 'Iowan Old Style', Georgia, serif";
const SANS = "'Roboto', sans-serif";

type Brand = { name: string; src: string; h?: number };
const BRANDS: Brand[] = [
  { name: "Accenture", src: accenture },
  { name: "Microsoft", src: microsoft },
  { name: "Avanade", src: avanade },
  { name: "Museum of Life and Science", src: museum, h: 52 }, // stacked, so it needs more height to read
  { name: "Laboratory for Analytic Sciences", src: las },
  { name: "Bath & Body Works", src: bathAndBodyWorks, h: 15 }, // a long, thin wordmark, so it is set smaller
  { name: "U.S. Steel", src: usSteel, h: 38 },
];

const ROLES = [
  {
    id: "technician",
    tab: "Lead design editor",
    when: "The Technician, 2026 – now",
    text: "I lead three designers who put out NC State’s student paper every week: 4,000+ copies, and up to 11,000 for special editions. The templates I set up took each issue from 7 hours to 3.",
  },
  {
    id: "ta",
    tab: "Teaching assistant",
    when: "Design courses, 2025 – 2026",
    text: "I run critiques, help plan the courses, and mentor undergraduates in interaction design, branding and typography.",
  },
  {
    id: "social",
    tab: "Social media content manager",
    when: "NC State",
    text: "I plan and make the content for our social media.",
  },
];

const STEPS = [
  "Copilot was a team rule, so I learned it by using it every day.",
  "I learned which AI tool fits which part of the design process.",
  "It made me faster, and it taught me human agency: let people decide, and spot the assumptions.",
];

const heading: CSSProperties = { fontFamily: SERIF, fontWeight: 400, fontSize: "var(--fs-h2, 36px)", lineHeight: "var(--lh-h2, 42px)", letterSpacing: "-0.02em", color: INK, textAlign: "center", margin: 0 };
const body: CSSProperties = { fontFamily: SANS, fontSize: "var(--fs-body, 17px)", lineHeight: "var(--lh-body, 28px)", color: INK, margin: 0 };
const sub: CSSProperties = { fontFamily: SANS, fontSize: "var(--fs-sec, 14px)", lineHeight: "var(--lh-sec, 21px)", color: INK, margin: 0 };
const eraTitle: CSSProperties = { fontFamily: SERIF, fontWeight: 500, fontSize: "var(--fs-h3, 26px)", lineHeight: "var(--lh-h3, 32px)", letterSpacing: "-0.015em", color: INK, margin: 0 };

/** A label split into letters, so the cursor wave can lift the ones near the pointer (same letters as the section bar). */
const Letters = memo(function Letters({ text }: { text: string }) {
  return (
    <>
      {Array.from(text).map((ch, i) => (
        <span key={i} className="pbar-letter pbar-still">
          {ch === " " ? "\u00a0" : ch}
        </span>
      ))}
    </>
  );
});

/** The chapter's eyebrow. Like the active label in the section bar: black, with green filling it left to right as you
    scroll through the chapter (the timeline sets --lp on the chapter), and letters that swell near the cursor. */
function EraLabel({ label }: { label: string }) {
  return (
    <RiseIn as="p" className="tl-eyebrow" style={{ ...sub, fontWeight: 500 }}>
      <span className="sr-only">{label}</span>
      <span aria-hidden className="tl-eyebrow-base">
        <Letters text={label} />
      </span>
      <span aria-hidden className="tl-eyebrow-fill">
        <Letters text={label} />
      </span>
    </RiseIn>
  );
}

/** The chapter label ("The Learning Curve", ...), the rail's node, and the chapter's content. */
function Era({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div data-node className="tl-era flex flex-col" style={{ gap: 8 }}>
      <span aria-hidden className="tl-node" />
      <EraLabel label={label} />
      {children}
    </div>
  );
}

/** The rail: a line down the side that fills as you read, with a Yarndings glyph riding its tip, and a dot per chapter
    that fills as the line reaches it. It only listens to scrolling while it is on screen. */
function Timeline({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const nodes = Array.from(el.querySelectorAll<HTMLElement>("[data-node]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1");
      nodes.forEach((n) => {
        n.setAttribute("data-on", "");
        n.style.setProperty("--lp", "1");
      });
      return;
    }
    let raf = 0;
    let h = 1;
    let offs: number[] = [];
    let last = -1;
    let lps: number[] = [];
    const measure = () => {
      h = Math.max(1, el.offsetHeight);
      offs = nodes.map((n) => n.offsetTop + 10);
      el.style.setProperty("--h", `${h - 12}px`);
    };
    const paint = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const line = window.innerHeight * 0.6;
      const y = Math.min(h, Math.max(0, line - r.top));
      const p = Math.round((y / h) * 500) / 500;
      if (p === last) return;
      last = p;
      el.style.setProperty("--p", String(p));
      nodes.forEach((n, i) => {
        const on = y >= offs[i];
        if (on !== n.hasAttribute("data-on")) on ? n.setAttribute("data-on", "") : n.removeAttribute("data-on");
        // how far through this chapter the line has got (its eyebrow fills green with it)
        const end = i + 1 < offs.length ? offs[i + 1] : h;
        const lp = Math.round(Math.min(1, Math.max(0, (y - offs[i]) / Math.max(1, end - offs[i]))) * 200) / 200;
        if (lp !== lps[i]) {
          lps[i] = lp;
          n.style.setProperty("--lp", String(lp));
        }
      });
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const resize = () => {
      measure();
      last = -1;
      lps = [];
      queue();
    };
    // The cursor wave on the eyebrows: letters near the pointer swell and lift, like the section bar's labels. Letter
    // positions are measured once when the pointer arrives (kept in page coordinates, so scrolling needs no re-read),
    // and only letters near the pointer are touched.
    const fine = !window.matchMedia("(hover: none)").matches && !document.documentElement.hasAttribute("data-fx-lite");
    let wraf = 0;
    let px = 0;
    let py = 0;
    let over = false;
    let letters: HTMLElement[] = [];
    let cx: number[] = [];
    let cy: number[] = [];
    let lit: number[] = [];
    let dirty = true;
    let measuredAt = 0;
    const measureLetters = () => {
      letters = Array.from(el.querySelectorAll<HTMLElement>(".tl-eyebrow .pbar-letter"));
      const sx = window.scrollX;
      const sy = window.scrollY;
      cx = [];
      cy = [];
      for (const l of letters) {
        const r = l.getBoundingClientRect();
        cx.push(r.left + r.width / 2 + sx);
        cy.push(r.top + r.height / 2 + sy);
      }
      lit = [];
      dirty = false;
      measuredAt = performance.now();
    };
    const wave = () => {
      wraf = 0;
      if (dirty || performance.now() - measuredAt > 1500) measureLetters();
      const sx = window.scrollX;
      const sy = window.scrollY;
      const next: number[] = [];
      if (over) {
        for (let k = 0; k < letters.length; k++) {
          const dy = (py + sy - cy[k]) / 30;
          if (dy > 2 || dy < -2) continue;
          const dx = (px + sx - cx[k]) / 34;
          const d2 = dx * dx + dy * dy;
          if (d2 > 10) continue;
          const w = Math.exp(-d2);
          if (w < 0.01) continue;
          letters[k].style.setProperty("--w", w.toFixed(3));
          next.push(k);
        }
      }
      for (const k of lit) if (!next.includes(k)) letters[k]?.style.setProperty("--w", "0");
      lit = next;
    };
    const queueWave = () => {
      if (!wraf) wraf = requestAnimationFrame(wave);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (!over) dirty = true;
      over = true;
      px = e.clientX;
      py = e.clientY;
      queueWave();
    };
    const onLeave = () => {
      over = false;
      queueWave();
    };
    if (fine) {
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
    }
    let listening = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !listening) {
          listening = true;
          resize();
          window.addEventListener("scroll", queue, { passive: true });
          window.addEventListener("resize", resize);
        } else if (!e.isIntersecting && listening) {
          listening = false;
          window.removeEventListener("scroll", queue);
          window.removeEventListener("resize", resize);
        }
      },
      { rootMargin: "20% 0px 20% 0px" },
    );
    io.observe(el);
    const ro = new ResizeObserver(() => {
      dirty = true;
      if (listening) resize();
    }); // the NC State text changes height as you switch roles
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(wraf);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div ref={ref} className="tl relative w-full flex flex-col" style={{ gap: 56 }}>
      <span aria-hidden className="tl-track" />
      <span aria-hidden className="tl-fill" />
      <span aria-hidden className="tl-glyph">q</span>
      {children}
    </div>
  );
}

/** NC State's three roles: real toggles, so they look like it, and the text under them changes. */
function Roles() {
  const [i, setI] = useState(0);
  const role = ROLES[i];
  const onKey = useCallback((e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    setI((v) => (v + (e.key === "ArrowRight" ? 1 : ROLES.length - 1)) % ROLES.length);
    requestAnimationFrame(() => (document.activeElement?.parentElement?.querySelector('[aria-selected="true"]') as HTMLElement | null)?.focus());
  }, []);
  return (
    <RiseIn className="flex flex-col" style={{ gap: 14 }}>
      <div role="tablist" aria-label="My roles at NC State" onKeyDown={onKey} className="flex flex-wrap" style={{ gap: 8 }}>
        {ROLES.map((r, k) => (
          <button key={r.id} type="button" role="tab" aria-selected={k === i} tabIndex={k === i ? 0 : -1} onClick={() => setI(k)} className="role-tab">
            {r.tab}
          </button>
        ))}
      </div>
      <div role="tabpanel" key={role.id} className="swap-in flex flex-col" style={{ gap: 4 }} aria-live="polite">
        <p style={sub}>{role.when}</p>
        <p style={body}>{role.text}</p>
      </div>
    </RiseIn>
  );
}

export function WorkStory() {
  const { dark } = useTheme();
  return (
    <section className="flex flex-col items-center w-full" style={{ gap: 28 }} aria-labelledby="work-exp">
      <div className="flex flex-col items-center" style={{ gap: 14 }}>
        <h2 id="work-exp" style={heading}>
          <TypeInView text="Work Experience" />
        </h2>
        <RiseIn as="p" style={{ ...body, textAlign: "center" }}>
          Over the past 3 years, I have been fortunate to design for these companies and institutions.
        </RiseIn>
      </div>

      <ul className="flex flex-wrap justify-center m-0 p-0 list-none" style={{ gap: "22px 36px", maxWidth: 600 }}>
        {BRANDS.map((b, k) => (
          <RiseIn as="li" key={b.name} index={k} className="flex items-center justify-center" style={{ minHeight: 40, minWidth: 96 }}>
            <img decoding="async" src={b.src} alt={b.name} draggable={false} className={`company-logo${dark ? " company-logo-dark" : ""}`} style={{ height: b.h ?? 34 }} />
          </RiseIn>
        ))}
      </ul>

      <Timeline>
        <Era label="The Learning Curve">
          <h3 style={eraTitle}>
            <BlurWords>NC State</BlurWords>
          </h3>
          <RiseIn as="p" style={body}>
            I study here, and I work here too.
          </RiseIn>
          <Roles />
        </Era>

        <Era label="Designing for the World">
          <h3 style={eraTitle}>
            <BlurWords>Accenture</BlurWords>
          </h3>
          <RiseIn as="p" style={sub}>
            UX Designer, XD Studio, Microsoft Business Group, 2023 – 2025
          </RiseIn>
          <RiseIn as="p" style={{ ...body, marginTop: 4 }}>
            This is where I learned to design with AI, at a company’s scale.
          </RiseIn>
          <ol className="m-0 p-0 list-none flex flex-col" style={{ gap: 10, marginTop: 4 }}>
            {STEPS.map((t, k) => (
              <RiseIn as="li" key={k} index={k} className="grid" style={{ gridTemplateColumns: "26px 1fr", columnGap: 4 }}>
                <span aria-hidden style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 18, lineHeight: "28px", color: FOREST }}>
                  {k + 1}
                </span>
                <span style={body}>{t}</span>
              </RiseIn>
            ))}
          </ol>
          <RiseIn as="p" style={{ fontFamily: SERIF, fontSize: 20, lineHeight: "30px", color: INK, margin: "6px 0 0", paddingLeft: 14, borderLeft: `2px solid ${FOREST}` }}>
            Designers matter more than ever, because we answer for the decisions.
          </RiseIn>
        </Era>

        <Era label="An Earlier Time">
          <h3 style={eraTitle}>
            <BlurWords>Pin 365, Creative Guns, Kuwaka Tech</BlurWords>
          </h3>
          <RiseIn as="p" style={sub}>
            UX Designer, Visual Designer, Independent Graphic Design Consultant
          </RiseIn>
          <RiseIn as="p" style={body}>
            This is where I tested my designs before AI was part of the process. It makes me the middle child: I know how to stay close to my design process, with or without AI.
          </RiseIn>
        </Era>
      </Timeline>
    </section>
  );
}
