import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useIsMobile } from "../lib/useIsMobile";

const SANS = "'Roboto', sans-serif";
const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/**
 * Buttons that open longer material in a full-screen reader, so the page itself stays short:
 * ReportButton opens a tall picture of a report, QuestionsButton opens a block of text.
 * Escape, the Close button or a click outside closes the reader.
 */

function Reader({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(8,8,8,0.92)", display: "flex", flexDirection: "column" }}
    >
      <div
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "14px 20px", fontFamily: SANS, color: "#fff", fontSize: "var(--fs-sec, 13px)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <span style={{ color: "rgba(255,255,255,0.8)" }}>{title}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          style={{ padding: "8px 16px", borderRadius: 999, border: "1px solid rgba(255,255,255,0.3)", background: "transparent", color: "#fff", fontFamily: SANS, fontSize: "var(--fs-sec, 13px)", cursor: "pointer" }}
        >
          Close
        </button>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto", WebkitOverflowScrolling: "touch", padding: "0 20px 20px" }}>{children}</div>
    </div>,
    document.body,
  );
}

function OpenButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="report-btn"
      style={{
        alignSelf: "flex-start",
        padding: "10px 18px",
        borderRadius: 999,
        border: "1px solid var(--forest)",
        background: "transparent",
        color: "var(--forest)",
        fontFamily: SANS,
        fontWeight: 500,
        fontSize: "var(--fs-sec, 16px)",
        lineHeight: "22px",
        textAlign: "left",
        cursor: "pointer",
      }}
    >
      {label}
    </button>
  );
}

export function ReportButton({ src, title, width, height }: { src: string; title: string; width: number; height: number }) {
  const [open, setOpen] = useState(false);
  const mobile = useIsMobile();
  return (
    <>
      <OpenButton label={`${mobile ? "Tap" : "Click"} here to view ${lowerFirst(title)}`} onClick={() => setOpen(true)} />
      {open && (
        <Reader title={title} onClose={() => setOpen(false)}>
          <img
            decoding="async"
            src={src}
            alt={title}
            width={width}
            height={height}
            draggable={false}
            onClick={(e) => e.stopPropagation()}
            // On a computer the report fits the screen width, capped so the text stays sharp. On a phone it is wide enough to read, and pans sideways.
            style={{ display: "block", margin: "0 auto", background: "#fff", maxWidth: "none", width: mobile ? 900 : "min(100%, 1400px)", height: "auto" }}
          />
        </Reader>
      )}
    </>
  );
}

export type TestQuestion = { task: string; looksFor: string; followUps: string[] };

export function QuestionsButton({ title, questions }: { title: string; questions: TestQuestion[] }) {
  const [open, setOpen] = useState(false);
  const mobile = useIsMobile();
  const text = { fontFamily: SANS, fontSize: 17, lineHeight: "26px", color: "#1a1a1a", margin: 0 } as const;
  const label = { ...text, fontSize: 14, lineHeight: "20px", fontWeight: 600, color: "rgba(0,0,0,0.5)" } as const;
  return (
    <>
      <OpenButton label={`${mobile ? "Tap" : "Click"} here to view ${lowerFirst(title)}`} onClick={() => setOpen(true)} />
      {open && (
        <Reader title={title} onClose={() => setOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ margin: "0 auto", maxWidth: 720, background: "#fff", borderRadius: 12, padding: mobile ? "24px 20px" : "40px 48px", display: "flex", flexDirection: "column", gap: 32 }}
          >
            {questions.map((q, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <p style={label}>Task {i + 1}</p>
                <p style={{ ...text, fontWeight: 700 }}>{q.task}</p>
                <p style={label}>What I looked for</p>
                <p style={text}>{q.looksFor}</p>
                <p style={label}>Follow-up questions</p>
                <ul style={{ ...text, paddingLeft: 22, listStyle: "disc", display: "flex", flexDirection: "column", gap: 6 }}>
                  {q.followUps.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Reader>
      )}
    </>
  );
}

export type TestScenario = { title: string; summary: string; tasks: string[] };

export function ScenariosButton({ title, scenarios }: { title: string; scenarios: TestScenario[] }) {
  const [open, setOpen] = useState(false);
  const mobile = useIsMobile();
  const text = { fontFamily: SANS, fontSize: 17, lineHeight: "26px", color: "#1a1a1a", margin: 0 } as const;
  const label = { ...text, fontSize: 14, lineHeight: "20px", fontWeight: 600, color: "rgba(0,0,0,0.5)" } as const;
  return (
    <>
      <OpenButton label={`${mobile ? "Tap" : "Click"} here to view ${lowerFirst(title)}`} onClick={() => setOpen(true)} />
      {open && (
        <Reader title={title} onClose={() => setOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ margin: "0 auto", maxWidth: 720, background: "#fff", borderRadius: 12, padding: mobile ? "24px 20px" : "40px 48px", display: "flex", flexDirection: "column", gap: 32 }}
          >
            {scenarios.map((sc, i) => (
              <div key={sc.title} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <p style={label}>Scenario {i + 1}</p>
                <p style={{ ...text, fontWeight: 700 }}>{sc.title}</p>
                <p style={text}>{sc.summary}</p>
                <p style={label}>Tasks</p>
                <ol style={{ ...text, paddingLeft: 22, listStyle: "decimal", display: "flex", flexDirection: "column", gap: 6 }}>
                  {sc.tasks.map((k) => (
                    <li key={k}>{k}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </Reader>
      )}
    </>
  );
}
