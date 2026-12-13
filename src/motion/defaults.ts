import type { CanvasQualityPolicy, SequenceCachePolicy } from "./types";

const MiB = 1024 * 1024;

function smallDevice() {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 850px), (pointer: coarse)').matches;
}

// Per flight, including its preview sheet. The inactive cache is trimmed to
// the two boundaries at handover. The browser manages its own HTTP cache.
export function defaultCachePolicy(): SequenceCachePolicy {
  const network = (navigator as Navigator & {
    connection?: { saveData?: boolean; downlink?: number; effectiveType?: string };
  }).connection;
  const smallPreview = Boolean(network?.saveData || (network?.downlink ?? Infinity) < 3.5 ||
    network?.effectiveType?.includes('2g') || network?.effectiveType === '3g');
  return smallDevice()
    ? { maxDecodedBytes: 80 * MiB, concurrency: 4, decodeRadius: 3, smallPreview, saveData: network?.saveData }
    : { maxDecodedBytes: 144 * MiB, concurrency: 6, decodeRadius: 8, smallPreview, saveData: network?.saveData };
}

export function defaultCanvasQuality(): CanvasQualityPolicy {
  return smallDevice()
    ? { maxDevicePixelRatio: 1.75, maxCanvasPixels: 1_250_000 }
    : { maxDevicePixelRatio: 1.5, maxCanvasPixels: 2_500_000 };
}
