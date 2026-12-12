import { Children, isValidElement, useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { TypeIn, typeDuration } from "./TypeIn";

/* Headings that sharpen into place, word by word, left to right: each word starts soft, a little low and faded, and
   settles as the heading scrolls into view. Built to cost almost nothing:
   - one shared IntersectionObserver for every heading on the page (no scroll listeners, no per-frame work)
   - it plays once per heading, then the observer lets go of it
   - only opacity, transform and blur are animated, per word, and the blur is dropped (filter: none) when it lands
   - no React state: the observer just sets a data attribute, so nothing re-renders
   - prefers-reduced-motion shows the text as it is (see .blur-words in index.css) */

let observer: IntersectionObserver | null = null;

function watch(el: HTMLElement | null) {
  if (!el) return;
  if (typeof IntersectionObserver === "undefined") {
    el.setAttribute("data-in", "");
    return;
  }
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).setAttribute("data-in", "");
          observer?.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.01 },
    );
  }
  observer.observe(el);
}

/** Split a heading's children into words. Plain text splits on spaces; any element (bold, a link) stays one piece. */
function toWords(children: ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  let n = 0;
  const push = (node: ReactNode) => {
    out.push(
      <span key={n} className="blur-word" style={{ ["--i" as string]: Math.min(n, 14) }}>
        {node}
      </span>,
    );
    n++;
  };
  Children.forEach(children, (child) => {
    if (typeof child === "string" || typeof child === "number") {
      // keep the spaces outside the words so the line can still wrap between them
      String(child)
        .split(/(\s+)/)
        .forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) out.push(" ");
          else push(part);
        });
    } else if (isValidElement(child) || child) {
      push(child);
    }
  });
  return out;
}

/** A heading: plain text types in letter by letter, each letter sharpening out of a blur, once it is on screen.
    Anything with elements in it (bold, a link) falls back to the word-by-word blur below.
    Until it is on screen the heading is just invisible plain text (no letter spans, no animations waiting), so a page
    with dozens of headings holds nothing extra; the letters are built when it arrives and stop animating when done. */
export function BlurWords({ children }: { children: ReactNode }) {
  if (typeof children === "string") return <TypedHeading text={children} />;
  return <BlurWordsOnly>{children}</BlurWordsOnly>;
}

function TypedHeading({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<"wait" | "play" | "done">("wait");

  useEffect(() => {
    if (phase !== "wait") return;
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setPhase("done");
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setPhase("play");
        io.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [phase]);

  useEffect(() => {
    if (phase !== "play") return;
    const id = window.setTimeout(() => setPhase("done"), typeDuration(text) + 400);
    return () => window.clearTimeout(id);
  }, [phase, text]);

  if (phase === "wait") {
    return (
      <span ref={ref} style={{ visibility: "hidden" }}>
        {text}
      </span>
    );
  }
  return (
    <span className={phase === "done" ? "type-done" : undefined}>
      <TypeIn text={text} blur />
    </span>
  );
}

function BlurWordsOnly({ children }: { children: ReactNode }) {
  const ref = useCallback((el: HTMLSpanElement | null) => watch(el), []);
  return (
    <span ref={ref} className="blur-words">
      {toWords(children)}
    </span>
  );
}

/** Anything that should rise into place (fade, a small lift, a soft blur that clears) once it scrolls into view.
    Same shared observer as the headings, so it costs next to nothing. `index` staggers siblings. */
export function RiseIn({
  as: Comp = "div",
  index = 0,
  className,
  style,
  children,
}: {
  as?: "div" | "li" | "p" | "span";
  index?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const ref = useCallback((el: HTMLElement | null) => watch(el), []);
  return (
    <Comp ref={ref as never} className={`rise${className ? ` ${className}` : ""}`} style={{ ...style, ["--i" as string]: Math.min(index, 10) }}>
      {children}
    </Comp>
  );
}
