import type { FrameSequenceDefinition } from "./types";

const frameUrl = (folder: string) => (index: number) =>
  `/assets/videos/${folder}/frame_${index.toString().padStart(3, "0")}.webp`;

const motionUrl = (name: string) => (strip: number) =>
  `/assets/editions/${name}_motion_${String(strip).padStart(2, '0')}.webp`;

export const NATURE_TO_SKY: FrameSequenceDefinition = {
  id: "nature-to-sky",
  frameCount: 121,
  frameUrl: frameUrl("nature_to_sky_frames"),
  motionUrl: motionUrl("nature_to_sky"),
  focus: { x: 0.5, y: 0.15 },
  preview: { url: "/assets/editions/nature_to_sky.webp", stride: 2, columns: 8 },
  smallPreview: { url: "/assets/editions/nature_to_sky_small.webp", stride: 3, columns: 7 },
  posters: { start: "/assets/images/backgrounds/nature.webp", end: "/assets/images/backgrounds/sky.webp" },
};

const natureSkyBoundary = NATURE_TO_SKY.frameUrl(
  NATURE_TO_SKY.frameCount - 1,
);
const skyToCityFrame = frameUrl("sky_to_city_frames");

export const SKY_TO_CITY: FrameSequenceDefinition = {
  id: "sky-to-city",
  endShade: "rgba(9,11,17,.76)",
  frameCount: 172,
  motionUrl: motionUrl("sky_to_city"),
  // Reuse the exact Nature exit asset. Frames 1..6 reconcile into the second
  // source sequence in the canvas renderer, so the shared Sky hold cannot pop.
  frameUrl: (index) => index === 0 ? natureSkyBoundary : skyToCityFrame(index),
  focus: { x: 0.5, y: 0.5 },
  entranceFocus: NATURE_TO_SKY.focus,
  preview: { url: "/assets/editions/sky_to_city.webp", stride: 2, columns: 10 },
  smallPreview: { url: "/assets/editions/sky_to_city_small.webp", stride: 3, columns: 8 },
  posters: { start: NATURE_TO_SKY.posters.end, end: "/assets/images/backgrounds/city.webp" },
  entranceBlendFrames: 6,
};

export const IMMERSION_SEQUENCES: readonly FrameSequenceDefinition[] = [
  NATURE_TO_SKY,
  SKY_TO_CITY,
];
