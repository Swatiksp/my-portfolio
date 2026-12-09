import journeyBase from "@/assets/research/journey-map.webp";
import journeySvg from "@/assets/research/journey-map.svg";
import ecosystemBase from "@/assets/research/ecosystem-map-full.webp";
import ecosystemSvg from "@/assets/research/ecosystem-map.svg";
import stakeholderBase from "@/assets/research/stakeholder-map-full.webp";
import stakeholderSvg from "@/assets/research/stakeholder-map.svg";
import { MapTour, type Ring, type TourStep } from "./MapTour";

/* All numbers are in each map's own units (the Figma frame's size), read from the Figma file. */

// shape builders: SVG path data
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}Z`;
const box = (x: number, y: number, w: number, h: number): Ring => ({ shapes: [rr(x, y, w, h, 22)] });

const JOURNEY: TourStep[] = [
  {
    // Phase 1 Direction and Phase 2 Generation, side by side
    cx: 908,
    cy: 700,
    w: 1380,
    rings: [
      box(289, 447, 612, 200),
      box(918, 447, 609, 200),
    ],
    hold: 1800,
  },
  {
    // the two intervention points, one under each phase
    cx: 908,
    cy: 3640,
    w: 1380,
    rings: [
      box(293, 3516, 606, 248),
      box(920, 3516, 606, 248),
    ],
    hold: 2200,
  },
];

// The ecosystem map was drawn at 3608 x 4226 in Figma and is shown at 3498 x 4096.
const F = 3498 / 3608;
const e = (v: number) => +(v * F).toFixed(1);
const eRR = (x: number, y: number, w: number, h: number, r: number) => rr(e(x), e(y), e(w), e(h), e(r));
// the idea pills are slanted tags, 340 x 100
const idea = (x: number, y: number) => `M${e(x + 24)} ${e(y)}L${e(x + 340)} ${e(y)}L${e(x + 316)} ${e(y + 100)}L${e(x)} ${e(y + 100)}Z`;

// Where the idea acts, as one outline that fits its parts: the raised slice, the central goal circle, the four ring labels
// (Phase-specific need, Interactions, Touchpoints, Phases) that sit across the slice's left edge, and the
// "Plan, Break Into Tasks, Implement" label above it. Nothing in it is cut through.
const ACTS: Ring = {
  pad: 7,
  shapes: [
    `M${e(1804)} ${e(2422)}V${e(772)}A${e(1650)} ${e(1650)} 0 0 1 ${e(3454)} ${e(2422)}Z`,
    circle(e(1804), e(2422), e(112)),
    eRR(1646.5, 903.5, 315, 107, 10),
    eRR(1646.5, 1298.5, 315, 107, 10),
    eRR(1646.5, 1742.5, 315, 79, 10),
    eRR(1646.5, 2063.5, 315, 107, 10),
    eRR(2933, 730, 579, 70, 10),
  ],
};

const ECOSYSTEM: TourStep[] = [
  {
    // the part of the lifecycle where the idea acts
    cx: 2505,
    cy: 1585,
    w: 2000,
    rings: [ACTS],
    hold: 1500,
  },
  {
    // the two ideas inside it, each outlined in its own slanted shape (the gap between them is small, so the clear areas stay close)
    cx: 2335,
    cy: 1440,
    w: 1150,
    rings: [
      { shapes: [idea(2154, 1355)], pad: 3 },
      { shapes: [idea(2320, 1475)], pad: 3 },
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
    // the pill with its grey glass rim (199 x 72), outlined as a pill with the same gap on every side
    rings: [{ shapes: [rr(1350.5, 1804, 199, 72, 36)], pad: 7 }],
    hold: 2400,
  },
];

export function JourneyTour({ ready }: { ready?: boolean }) {
  return <MapTour src={journeyBase} svgSrc={journeySvg} alt="User journey map: The Conductor" width={3446} height={4096} steps={JOURNEY} maxVh={0.9} ready={ready} />;
}

export function EcosystemTour({ onDone }: { onDone?: () => void }) {
  return <MapTour src={ecosystemBase} svgSrc={ecosystemSvg} alt="Ecosystem map" width={3498} height={4096} steps={ECOSYSTEM} onDone={onDone} />;
}

/** Plays after the ecosystem map. Its frame is the stakeholder map's own shape, narrow enough (81% of its column) that it stands exactly as tall as the ecosystem map beside it. */
export function StakeholderTour({ ready }: { ready?: boolean }) {
  return <MapTour src={stakeholderBase} svgSrc={stakeholderSvg} alt="Stakeholder map" width={2240} height={3226} steps={STAKEHOLDER} widthShare={2240 / 3226 / (3498 / 4096)} ready={ready} />;
}
