import { useEffect, useRef, useState } from "react";
import { useIsMobile } from "../lib/useIsMobile";
import { useReducedMotion } from "motion/react";
import { useNearViewport } from "../lib/useNearViewport";
import cardBg from "@/assets/final-outcomes/bg.jpg";

const INK = "var(--ink)";
const SANS = "'Roboto', sans-serif";

// The recordings were slow enough to read as stills, so they play faster.
const PLAYBACK_RATE = 1.8;

// the recordings themselves: 960 x 540, with a strip of black down each side
const VIDEO_W = 960;
const VIDEO_H = 540;
const BLACK_EDGE = 14;
const MEDIA_W = 1280;
const MEDIA_H = 757;

const VIDEOS = [
  {
    title: "Report Queue",
    src: "/videos/final-outcomes/report-queue.mp4",
    copy: "High-priority and recent reports, sorted and filterable by status, so the next edit is the one that is actually due.",
  },
  {
    title: "Infinite Canvas",
    src: "/videos/final-outcomes/infinite-canvas.mp4",
    copy: "Sources on the left, the report in the middle, edits and flags on the right. Tiers sit in space so matching passages stay on screen.",
  },
  {
    title: "Multi-Tier Analysis",
    src: "/videos/final-outcomes/multi-tier-analysis.mp4",
    copy: "The same finding, rewritten for each clearance. A change on one tier flags the others before a source leaks.",
  },
  {
    title: "Mind Map View",
    src: "/videos/final-outcomes/mind-map-view.mp4",
    copy: "Sources, policies, and annotations as a map, so Marcus can see how a sentence is grounded before he signs off.",
  },
  {
    title: "Policy Search Engine",
    src: "/videos/final-outcomes/policy-search-engine.mp4",
    copy: "Search that returns the policy and the reason, not just a keyword hit, with a path back from the flag.",
  },
  {
    title: "Timeline",
    src: "/videos/final-outcomes/timeline-1.mp4",
    copy: "How the report moved: who touched it, what changed, and when the deadline actually is.",
  },
] as const;

/**
 * Six high-fidelity walkthroughs, laid out as in the Figma "OutcomeVideoCard":
 * title + copy on the left, then the glass frame holding the walkthrough.
 * Only the card in view plays; the others pause.
 */
export function OutcomeVideoCards() {
  const reduceMotion = useReducedMotion();
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const cards = cardRefs.current;
    const ratios = new Map<Element, number>();

    const apply = () => {
      let best = -1;
      let bestRatio = 0.4;
      cards.forEach((el, i) => {
        if (!el) return;
        const r = ratios.get(el) ?? 0;
        if (r > bestRatio) {
          bestRatio = r;
          best = i;
        }
      });
      setActive(best === -1 ? null : best);
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => ratios.set(e.target, e.intersectionRatio));
        apply();
      },
      { threshold: [0, 0.25, 0.4, 0.5, 0.6, 0.75, 1], rootMargin: "-12% 0px -12% 0px" },
    );

    cards.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    videoRefs.current.forEach((video, i) => {
      if (!video) return;
      if (!reduceMotion && i === active) {
        if (video.currentTime > 0.1) video.currentTime = 0; // a seek to 0 when already there only makes Safari repaint
        video.playbackRate = PLAYBACK_RATE;
        const play = video.play();
        if (play) play.catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [active, reduceMotion]);

  return (
    <div className="flex flex-col w-full items-center" style={{ gap: 40 }}>
      {VIDEOS.map((v, i) => (
        <OutcomeVideoCard
          key={v.src}
          title={v.title}
          copy={v.copy}
          src={v.src}
          playWhenReady={!reduceMotion && i === active}
          cardRef={(el) => {
            cardRefs.current[i] = el;
          }}
          videoRef={(el) => {
            videoRefs.current[i] = el;
          }}
        />
      ))}
    </div>
  );
}

function OutcomeVideoCard({
  title,
  copy,
  src,
  playWhenReady,
  cardRef,
  videoRef,
}: {
  title: string;
  copy: string;
  src: string;
  /** This card is the one on screen. The parent starts it when that changes, but the source may arrive a moment later. */
  playWhenReady: boolean;
  cardRef: (el: HTMLDivElement | null) => void;
  videoRef: (el: HTMLVideoElement | null) => void;
}) {
  // Safari downloads a whole video as soon as it has a source, whatever preload says, so a card only gets its
  // source once it is close to the screen.
  const holderRef = useRef<HTMLDivElement | null>(null);
  const near = useNearViewport(holderRef, "2000px 0px");
  const mobile = useIsMobile();
  const poster = src.replace("/final-outcomes/", "/final-outcomes/posters/").replace(/\.mp4$/, ".jpg");
  return (
    <div
      ref={(el) => {
        holderRef.current = el;
        cardRef(el);
      }}
      className="flex flex-col items-center w-full"
      style={{ gap: 20 }}
    >
      <div className="flex flex-col items-center text-center" style={{ gap: 10, maxWidth: 573 }}>
        <p
          className="m-0"
          style={{
            fontFamily: SANS,
            fontWeight: 500,
            fontSize: "var(--fs-lead, 20px)",
            lineHeight: "var(--lh-lead, 26px)",
            color: INK,
          }}
        >
          {title}
        </p>
        <p
          className="m-0"
          style={{ fontFamily: SANS, fontWeight: 400, fontSize: "var(--fs-sec, 16px)", lineHeight: "var(--lh-sec, 24px)", color: "rgba(var(--ink-rgb),0.72)" }}
        >
          {copy}
        </p>
      </div>

      {mobile ? (
        /* Phone: no glass frame. The recordings are 960 x 540 with about 14px of black down each side, so the
           video is drawn a little wider than its box and the black falls outside it. */
        <div className="relative w-full overflow-hidden" style={{ aspectRatio: `${VIDEO_W - 2 * BLACK_EDGE} / ${VIDEO_H}`, borderRadius: 2 }}>
          {/* The first frame sits under the video. Safari paints a blank frame each time a video starts or loops;
              with the same picture underneath, that instant shows the first frame instead of a white flash. */}
          <img
            decoding="async"
            src={poster}
            alt=""
            aria-hidden
            draggable={false}
            className="absolute block select-none"
            style={{
              top: 0,
              left: `${(-BLACK_EDGE / (VIDEO_W - 2 * BLACK_EDGE)) * 100}%`,
              width: `${(VIDEO_W / (VIDEO_W - 2 * BLACK_EDGE)) * 100}%`,
              maxWidth: "none",
              height: "100%",
              objectFit: "cover",
            }}
          />
          <video
            ref={videoRef}
            src={near ? src : undefined}
            muted
            loop
            playsInline
            preload="metadata"
            onLoadedMetadata={(e) => { e.currentTarget.playbackRate = PLAYBACK_RATE; }}
            onLoadedData={(e) => {
              if (playWhenReady) e.currentTarget.play().catch(() => {});
            }}
            disablePictureInPicture
            aria-label={title}
            className="absolute block"
            style={{
              top: 0,
              left: `${(-BLACK_EDGE / (VIDEO_W - 2 * BLACK_EDGE)) * 100}%`,
              width: `${(VIDEO_W / (VIDEO_W - 2 * BLACK_EDGE)) * 100}%`,
              maxWidth: "none",
              height: "100%",
              objectFit: "cover",
              background: "transparent",
            }}
          />
        </div>
      ) : (
      <div
        className="relative w-full overflow-hidden"
        // the frame is sized by what is inside it, so it hugs the recording at any width: backdrop padding 10 / 12,
        // glass padding 10, and a picture box that has the shape of the recording without its black strips
        style={{ padding: "10px 12px", borderRadius: 20 }}
      >
        <img decoding="async"
          src={cardBg}
          alt=""
          draggable={false}
          className="absolute select-none"
          style={{
            left: "50%",
            top: "50%",
            width: "150%",
            maxWidth: "none",
            height: `${(1095 / MEDIA_H) * 100}%`,
            transform: "translate(-50%, -50%)",
            objectFit: "cover",
          }}
        />

        {/* Glass frame: white @ 50%, blur 24 (Figma) */}
        <div
          className="relative"
          style={{
            padding: 10,
            borderRadius: 20,
            background: "var(--glass)",
            boxShadow: "0 16px 40px rgba(89,51,13,0.24)",
          }}
        >
          {/* The recording is 960 x 540 with 14px of black down each side. The box is the shape of the picture without
              them, and the video is drawn a little wider than the box so the black falls outside it: no strips, and
              nothing else cropped, at any width. */}
          <div className="relative w-full overflow-hidden" style={{ aspectRatio: `${VIDEO_W - 2 * BLACK_EDGE} / ${VIDEO_H}`, borderRadius: 10 }}>
            <video
              ref={videoRef}
              src={near ? src : undefined}
              poster={poster}
              muted
              loop
              playsInline
              preload="metadata"
              onLoadedMetadata={(e) => { e.currentTarget.playbackRate = PLAYBACK_RATE; }}
              onLoadedData={(e) => {
                if (playWhenReady) e.currentTarget.play().catch(() => {});
              }}
              disablePictureInPicture
              aria-label={title}
              className="absolute block"
              style={{
                top: 0,
                left: `${(-BLACK_EDGE / (VIDEO_W - 2 * BLACK_EDGE)) * 100}%`,
                width: `${(VIDEO_W / (VIDEO_W - 2 * BLACK_EDGE)) * 100}%`,
                maxWidth: "none",
                height: "100%",
                objectFit: "cover",
                background: "transparent",
              }}
            />
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
