/* A safety net for the text effects (typing + blur on headings, the progress bar's letter wave and rise).
   They are built to be cheap, but a slow phone or a busy page can still struggle, and scrolling must always stay smooth.
   So the effects step aside on their own:
   - on a small machine (4 cores or fewer, 4 GB of memory or less, or Data Saver on) they start in "lite" mode
   - otherwise the first few seconds of scrolling are timed, and if too many frames run long, the site drops to lite mode
   Lite mode (html[data-fx-lite], see index.css) keeps the typing but removes the blur, and stops the progress bar's wave
   and rise. The timer only runs while the page is scrolling and switches itself off after a few hundred frames. */

const LONG = 28; // ms: a frame this slow is a visible hitch at 60 Hz (a 120 Hz screen reports about 8 ms)
const WINDOW = 45; // frames judged together
const MAX_FRAMES = 360; // then stop watching

export function startFxGuard() {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  const lite = () => root.setAttribute("data-fx-lite", "");
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if ((nav.hardwareConcurrency && nav.hardwareConcurrency <= 4) || (nav.deviceMemory && nav.deviceMemory <= 4) || nav.connection?.saveData) {
    lite();
    return;
  }

  let raf = 0;
  let last = 0;
  let idle = 0;
  let seen = 0;
  let slow = 0;
  let inWindow = 0;

  const tick = (now: number) => {
    if (last) {
      const gap = now - last;
      if (gap < 250) {
        // (a longer gap is the page being idle or in the background, not a slow frame)
        seen++;
        inWindow++;
        if (gap > LONG) slow++;
        if (inWindow >= WINDOW) {
          if (slow / inWindow > 0.2) {
            lite();
            stop();
            return;
          }
          inWindow = 0;
          slow = 0;
        }
        if (seen >= MAX_FRAMES) {
          stop();
          return;
        }
      }
    }
    last = now;
    raf = requestAnimationFrame(tick);
  };

  const onScroll = () => {
    window.clearTimeout(idle);
    idle = window.setTimeout(() => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    }, 160);
    if (!raf) raf = requestAnimationFrame(tick);
  };

  const stop = () => {
    window.removeEventListener("scroll", onScroll);
    window.clearTimeout(idle);
    cancelAnimationFrame(raf);
    raf = 0;
  };

  window.addEventListener("scroll", onScroll, { passive: true });
}
