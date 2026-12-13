import { frameWindow } from './math';
import type { DecodedFrame, FrameSequenceDefinition, Preview, SequenceCachePolicy } from './types';

// A whole sheet counts as one decoded image, regardless of the number of tiles.
const SHEET = -1;
// Negative keys below SHEET are 3×2 strips, sampled every third frame.
const STRIDE = 3;
const SPAN = 6 * STRIDE;
const stripKey = (index: number) => -2 - Math.floor(index / SPAN);
const SETTLE_MS = 140;
const FAST_SHEET_MS = 265;

export class FrameRepository {
  private readonly frames = new Map<number, DecodedFrame>();
  private readonly loading = new Map<number, HTMLImageElement>();
  private readonly failed = new Set<number>();
  private readonly posters = new Set<number>();
  private queue: number[] = [];
  private wanted = new Set<number>();
  private bytes = 0;
  private disposed = false;
  private center = 0;
  private direction = 1;
  private hold = true;
  private constrained = false;
  private settle = 0;
  private preview?: Preview;
  private readonly end: number;

  constructor(
    readonly sequence: FrameSequenceDefinition,
    private readonly policy: SequenceCachePolicy,
    private readonly onReady: (repository: FrameRepository) => void,
  ) {
    if (!Number.isInteger(sequence.frameCount) || sequence.frameCount < 1) {
      throw new RangeError('sequence.frameCount must be a positive integer');
    }
    this.end = sequence.frameCount - 1;
  }

  get estimatedBytes() { return this.bytes; }

  prepare(target: number, direction: number, still = false) {
    if (this.disposed) return;
    this.center = target;
    this.direction = direction < 0 ? -1 : 1;
    this.hold = still;
    if (!still && !this.preview) {
      this.preview = (this.policy.smallPreview || this.constrained || this.policy.maxDecodedBytes < 100 * 1024 ** 2)
        ? this.sequence.smallPreview ?? this.sequence.preview
        : this.sequence.preview;
    }
    this.plan();
  }

  /** A single fallback sheet covers arbitrary jumps. Stream sharper strips
   * ahead of the playhead and add individual frames where bandwidth allows. */
  private plan(settled = false) {
    clearTimeout(this.settle);
    const target = this.center;
    const order = new Set<number>();
    const sheet = this.preview && !this.failed.has(SHEET);
    const waiting = sheet && !this.frames.has(SHEET);
    const usePreview = sheet && (waiting || this.constrained);

    if (!this.hold && sheet) order.add(SHEET);
    if (this.hold || !usePreview || settled || target === 0 || target === this.end) {
      order.add(target);
    } else if (!this.frames.has(target)) {
      this.settle = window.setTimeout(() => this.plan(true), SETTLE_MS);
    }

    if (!this.hold && !waiting) {
      if (this.sequence.motionUrl && !this.policy.saveData) {
        const current = stripKey(target);
        const next = current - this.direction;
        order.add(current);
        if (next <= -2 && next >= stripKey(this.end)) order.add(next);
        for (const key of this.frames.keys()) {
          if (key < SHEET && !order.has(key)) this.forget(key);
        }
      }
      order.add(0);
      order.add(this.end);
      if (!usePreview) {
        const nearby = frameWindow(target, this.policy.decodeRadius, this.sequence.frameCount, this.direction);
        for (const i of nearby) if ((i - target) * this.direction >= -2) order.add(i);
      }
    }

    // Never append a new window to an old backlog. Keep a sheet in flight
    // across the first/last frame of an already prewarmed scene.
    if (this.loading.has(SHEET)) order.add(SHEET);
    this.wanted = order;
    this.queue = [...order].filter(i =>
      !this.frames.has(i) && !this.loading.has(i) && !this.failed.has(i)
    );
    this.pump();
  }

  private pump() {
    while (!this.disposed && this.queue.length && this.loading.size < this.policy.concurrency) {
      const index = this.queue.shift()!;
      const image = new Image();
      const started = performance.now();
      this.loading.set(index, image);
      image.decoding = 'async';
      image.fetchPriority = index === SHEET || index === stripKey(this.center) ? 'high'
        : index === this.center || index < SHEET ? 'auto' : 'low';
      const finish = (ok: boolean) => {
        if (this.loading.get(index) !== image) return;
        this.loading.delete(index);
        image.onload = image.onerror = null;
        if (!ok || !image.naturalWidth) {
          // Each boundary has its own still. Never strand the artists against
          // the cave if the last frame of their sky failed.
          if ((index === 0 || index === this.end) && !this.posters.has(index)) {
            this.posters.add(index);
            if (this.wanted.has(index)) this.queue.unshift(index);
          } else this.failed.add(index);
        } else if (this.wanted.has(index)) {
          const width = image.naturalWidth;
          const height = image.naturalHeight;
          const estimatedBytes = width * height * 4;
          this.bytes += estimatedBytes;
          this.frames.set(index, { index, source: image, width, height, estimatedBytes });
          this.evict();
          const elapsed = performance.now() - started;
          if (index === SHEET) this.constrained = this.policy.smallPreview || elapsed > FAST_SHEET_MS;
          // A measured entrance frame also informs browsers without
          // navigator.connection. A fast cached sheet can upgrade this later.
          else if (index === 0 && !this.preview && elapsed > 550) this.constrained = true;
          this.onReady(this);
        }
        if (index === SHEET && !this.hold) this.plan();
        else this.pump();
      };
      image.onload = () => {
        if (image.decode) void image.decode().then(() => finish(true), () => finish(image.complete));
        else finish(true);
      };
      image.onerror = () => finish(false);
      image.src = index === SHEET ? this.preview!.url
        : index < SHEET ? this.sequence.motionUrl!(-index - 2)
        : this.posters.has(index) ? (index === 0 ? this.sequence.posters.start : this.sequence.posters.end)
        : this.sequence.frameUrl(index);
    }
  }

  private forget(index: number) {
    const entry = this.frames.get(index);
    if (!entry) return;
    this.bytes -= entry.estimatedBytes;
    this.frames.delete(index);
  }

  private evict() {
    // Evict the far end of the previous window first. The sheet and bookends
    // are valuable for a jump, a reverse scroll or the shared sky hold.
    while (this.bytes > this.policy.maxDecodedBytes && this.frames.size > 1) {
      let candidate: number | undefined;
      let best = -Infinity;
      for (const index of this.frames.keys()) {
        if (index === this.center) continue;
        const priority = index === SHEET ? -3 : index < SHEET ? -1 : index === 0 || index === this.end ? -2 :
          Math.abs(index - this.center) + (this.wanted.has(index) ? 0 : this.sequence.frameCount);
        if (priority > best) {
          candidate = index;
          best = priority;
        }
      }
      if (candidate === undefined) break;
      this.forget(candidate);
    }
  }

  bestFrame(target: number, direction: number): DecodedFrame | undefined {
    const exact = this.frames.get(target);
    if (exact) return exact;
    const sheet = this.frames.get(SHEET);
    const preview = this.preview;
    let nearest: DecodedFrame | undefined;
    for (const [index, entry] of this.frames) {
      if (index < 0 || (target - index) * direction < 0) continue;
      if (!nearest || Math.abs(target - index) < Math.abs(target - nearest.index)) nearest = entry;
    }
    if (!this.constrained && nearest && Math.abs(target - nearest.index) === 1) return nearest;
    const strip = this.frames.get(stripKey(target));
    if (strip) {
      const start = target - target % SPAN;
      return this.sample(strip, target, start, STRIDE, 3, Math.min(this.end, start + SPAN - 1));
    }
    if (!sheet || !preview) return nearest;
    return this.sample(sheet, target, 0, preview.stride, preview.columns, this.end);
  }

  private sample(sheet: DecodedFrame, target: number, start: number, stride: number, columns: number, end: number): DecodedFrame {
    // Between two sampled frames blend their tiles at the target time. A
    // late full-resolution frame can improve detail without moving backwards.
    const size = sheet.width / columns;
    const cell = Math.floor((target - start) / stride);
    const tile = (i: number) => ({ x: (i % columns) * size, y: Math.floor(i / columns) * size });
    const weight = (target % stride) / stride;
    const nextFrame = start + (cell + 1) * stride;
    // The final two positions of a strip interpolate towards the first
    // sample of the adjacent strip. Never sample an unfilled final cell.
    const adjacent = nextFrame > end && nextFrame <= this.end
      ? this.frames.get(stripKey(nextFrame)) : undefined;
    const next = !weight ? undefined : adjacent ? { x: 0, y: 0, weight, source: adjacent.source }
      : nextFrame <= end ? { ...tile(cell + 1), weight } : undefined;
    return {
      index: target, source: sheet.source, width: size, height: size, estimatedBytes: 0,
      tile: { ...tile(cell), next },
    };
  }

  compact() {
    clearTimeout(this.settle);
    this.hold = true;
    this.queue = [];
    this.wanted = new Set([0, this.end]);
    for (const i of this.frames.keys()) if (!this.wanted.has(i)) this.forget(i);
    for (const [i, image] of this.loading) {
      if (!this.wanted.has(i)) this.cancel(i, image);
    }
  }

  private cancel(i: number, image: HTMLImageElement) {
    this.loading.delete(i);
    image.onload = image.onerror = null;
    image.removeAttribute('src');
  }

  dispose() {
    this.disposed = true;
    clearTimeout(this.settle);
    this.queue = [];
    for (const [index, image] of this.loading) this.cancel(index, image);
    this.frames.clear();
    this.bytes = 0;
  }
}
