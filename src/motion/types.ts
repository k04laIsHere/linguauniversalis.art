export type Preview = { url: string; stride: number; columns: number };

export interface CropFocus {
  /** Horizontal focal position, where 0 is left and 1 is right. */
  x: number;
  /** Vertical focal position, where 0 is top and 1 is bottom. */
  y: number;
}

export interface FrameSequenceDefinition {
  id: string;
  frameCount: number;
  frameUrl: (index: number) => string;
  focus?: CropFocus;
  /** Crop used by canonical frame 0 before reconciliation to `focus`. */
  entranceFocus?: CropFocus;
  preview?: Preview;
  smallPreview?: Preview;
  motionUrl?: (strip: number) => string;
  endShade?: string;
  posters: { start: string; end: string };
  /**
   * Reconcile a canonical frame 0 into this sequence over frames 1..N.
   * Frame 0 remains the exact shared boundary; later frames are composited
   * deterministically over it until opacity reaches one.
   */
  entranceBlendFrames?: number;
}

export interface SequenceCachePolicy {
  /** Decoded bitmap budget. A 1280 square RGBA frame is roughly 6.25 MiB. */
  maxDecodedBytes: number;
  /** Number of fetch/decode jobs allowed at once. */
  concurrency: number;
  /** Decoded frames kept around the currently requested frame. */
  decodeRadius: number;
  smallPreview: boolean;
  saveData?: boolean;
}

export interface CanvasQualityPolicy {
  maxDevicePixelRatio: number;
  /** Hard cap for backing-store pixels, independent of CSS viewport size. */
  maxCanvasPixels: number;
}

export interface DecodedFrame {
  index: number;
  source: CanvasImageSource;
  width: number;
  height: number;
  estimatedBytes: number;
  /** Source offset when this is a tile in the scrub preview. */
  tile?: {
    x: number;
    y: number;
    next?: { x: number; y: number; weight: number; source?: CanvasImageSource };
  };
}
