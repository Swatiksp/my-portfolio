import journeyBase from "@/assets/research/journey-map.webp";
import journeySvg from "@/assets/research/journey-map.svg";
import journeyPhases from "@/assets/research/journey-zoom-phases.webp";
import journeyIdeas from "@/assets/research/journey-zoom-ideas.webp";
import ecosystemBase from "@/assets/research/ecosystem-map-full.webp";
import ecosystemSvg from "@/assets/research/ecosystem-map.svg";
import stakeholderBase from "@/assets/research/stakeholder-map-full.webp";
import stakeholderSvg from "@/assets/research/stakeholder-map.svg";
import { MapTour, type TourStep } from "./MapTour";

/* All numbers are in each map's own units (the Figma frame's size), read from the Figma file. */

const JOURNEY: TourStep[] = [
  {
    // Phase 1 Direction and Phase 2 Generation, side by side
    cx: 908,
    cy: 700,
    w: 1500,
    rings: [
      { x: 289, y: 447, w: 612, h: 200 },
      { x: 918, y: 447, w: 609, h: 200 },
    ],
    hold: 1800,
    crop: { src: journeyPhases, rect: { x: 100, y: 40, w: 1600, h: 1200 } },
  },
  {
    // the two intervention points, one under each phase
    cx: 908,
    cy: 3640,
    w: 1500,
    rings: [
      { x: 293, y: 3516, w: 606, h: 248 },
      { x: 920, y: 3516, w: 606, h: 248 },
    ],
    hold: 2200,
    crop: { src: journeyIdeas, rect: { x: 100, y: 2896, w: 1600, h: 1200 } },
  },
];

const ECOSYSTEM: TourStep[] = [
  {
    // the part of the lifecycle where the idea acts: Specify, and Plan / Break into tasks / Implement
    cx: 2547,
    cy: 1547,
    w: 1900,
    rings: [{ x: 1727, y: 690, w: 1720, h: 1680 }],
    hold: 1500,
  },
  {
    // the two ideas inside it
    cx: 2335,
    cy: 1440,
    w: 1150,
    rings: [
      { x: 2090, y: 1312, w: 328, h: 99 },
      { x: 2249, y: 1427, w: 328, h: 99 },
    ],
    hold: 2200,
  },
];

const STAKEHOLDER: TourStep[] = [
  {
    // the senior-level engineer, who reviews assumptions
    cx: 1450,
    cy: 1840,
    w: 800,
    rings: [{ x: 1354, y: 1808, w: 193, h: 66 }],
    hold: 2400,
  },
];

export function JourneyTour({ ready }: { ready?: boolean }) {
  return <MapTour src={journeyBase} svgSrc={journeySvg} alt="User journey map: The Conductor" width={3446} height={4096} steps={JOURNEY} ready={ready} />;
}

export function EcosystemTour({ onDone }: { onDone?: () => void }) {
  return <MapTour src={ecosystemBase} svgSrc={ecosystemSvg} alt="Ecosystem map" width={3498} height={4096} steps={ECOSYSTEM} onDone={onDone} />;
}

/** Plays after the ecosystem map. Its frame is cut to the ecosystem map's shape so the two stand the same height; the map sits in it, narrower. */
export function StakeholderTour({ ready }: { ready?: boolean }) {
  return <MapTour src={stakeholderBase} svgSrc={stakeholderSvg} alt="Stakeholder map" width={2240} height={3226} steps={STAKEHOLDER} frameAspect={3498 / 4096} ready={ready} />;
}
