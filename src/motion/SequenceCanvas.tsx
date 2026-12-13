import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { defaultCachePolicy, defaultCanvasQuality } from './defaults';
import { FrameRepository } from './FrameRepository';
import { SequenceRepositoryPool } from './SequenceRepositoryPool';
import { computeBackingStore, coverSourceRect, entranceBlendOpacity, frameIndexForProgress, sequenceFocusForFrame } from './math';
import type { DecodedFrame, FrameSequenceDefinition } from './types';

export interface SequenceCanvasHandle {
  activateSequence: (sequence: FrameSequenceDefinition, progress: number) => void;
  prewarmSequence: (sequence: FrameSequenceDefinition, progress: number) => void;
  setPortalOffset: (offset: number) => void;
  redraw: () => void;
}

export interface SequenceCanvasProps {
  sequence: FrameSequenceDefinition;
  className?: string;
}

type Visual = { frame: DecodedFrame; sequence: FrameSequenceDefinition; base?: DecodedFrame };

/** All decoder and canvas state belongs to one mounted journey. */
class Player implements SequenceCanvasHandle {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly quality = defaultCanvasQuality();
  private readonly pool: SequenceRepositoryPool<FrameRepository>;
  private readonly resize: ResizeObserver;
  private visual?: Visual;
  private target = -1;
  private direction = 1;
  private offset = -1;
  private paintRequest = 0;
  private resizeRequest = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas unavailable');
    this.ctx = ctx;
    const policy = defaultCachePolicy();
    this.pool = new SequenceRepositoryPool(
      definition => new FrameRepository(definition, policy, repo => {
        if (repo !== this.pool.getActive()?.repository || this.paintRequest) return;
        if (this.visual?.frame.index === this.target && !this.visual.frame.tile &&
            this.visual.sequence === repo.sequence) return;
        // Decode callbacks can arrive in bursts. Never paint stale completions.
        this.paintRequest = requestAnimationFrame(() => {
          this.paintRequest = 0;
          this.present();
        });
      }),
      repo => repo.dispose(),
    );
    this.resize = new ResizeObserver(() => {
      if (this.resizeRequest) return;
      this.resizeRequest = requestAnimationFrame(() => {
        this.resizeRequest = 0;
        this.resizeToViewport();
      });
    });
    this.resize.observe(canvas);
    this.resizeToViewport();
  }

  private resizeToViewport() {
    const { clientWidth, clientHeight } = this.canvas;
    if (!clientWidth || !clientHeight) return;
    const { width, height } = computeBackingStore(
      clientWidth, clientHeight, window.devicePixelRatio || 1,
      this.quality.maxDevicePixelRatio, this.quality.maxCanvasPixels,
    );
    if (width === this.canvas.width && height === this.canvas.height) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx.imageSmoothingQuality = 'medium';
    this.redraw();
  }

  private paint({ frame, sequence, base }: Visual) {
    const { ctx, canvas } = this;
    const focus = sequenceFocusForFrame(sequence, frame.index);
    const draw = (image: DecodedFrame, alpha = 1) => {
      const { sx, sy, sw, sh } = coverSourceRect(image.width, image.height, canvas.width, canvas.height, focus);
      const region = (x: number, y: number, source = image.source) =>
        ctx.drawImage(source, sx + x, sy + y, sw, sh, 0, 0, canvas.width, canvas.height);
      const next = image.tile?.next;
      // Compensate for source-over alpha when the sky itself is also blending.
      ctx.globalAlpha = next ? alpha * (1 - next.weight) / (1 - alpha * next.weight) : alpha;
      region(image.tile?.x ?? 0, image.tile?.y ?? 0);
      if (next) {
        ctx.globalAlpha = alpha * next.weight;
        region(next.x, next.y, next.source);
      }
    };

    if (base) draw(base);
    draw(frame, base ? entranceBlendOpacity(frame.index, sequence.entranceBlendFrames) : 1);
    ctx.globalAlpha = 1;
    // Grade the entire skyline as we descend. Keep the shared sky unchanged
    // and the final exposure identical wherever the catalogue is scrolled.
    if (sequence.endShade) {
      const t = Math.max(0, (frame.index / (sequence.frameCount - 1) - .54) / .46);
      ctx.fillStyle = sequence.endShade;
      ctx.globalAlpha = t * t * (3 - 2 * t);
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
    }
  }

  private present() {
    const entry = this.pool.getActive();
    if (!entry) return;
    const { definition: sequence, repository } = entry;
    const frame = repository.bestFrame(this.target, this.direction);
    if (!frame) return; // Keep the last good pixels until this scene is drawable.
    const last = this.visual?.sequence === sequence ? this.visual.frame : null;
    if (last) {
      if (last.index === frame.index && last.source === frame.source) return;
      const delta = this.target - last.index;
      const step = frame.index - last.index;
      if (step * delta < 0 || Math.abs(step) > Math.abs(delta)) return;
      if (step === 0 && (!last.tile || (frame.tile && last.width >= frame.width))) return;
    }
    const blend = frame.index > 0 && frame.index < (sequence.entranceBlendFrames ?? 0);
    const base = blend ? repository.bestFrame(0, 1) : undefined;
    if (blend && !base) return;
    this.visual = { frame, sequence, base };
    this.paint(this.visual);
  }

  activateSequence(sequence: FrameSequenceDefinition, progress: number) {
    const target = frameIndexForProgress(progress, sequence.frameCount);
    let entry = this.pool.getActive();
    const switched = entry?.definition.id !== sequence.id;
    if (switched || !entry) {
      const { current, previous } = this.pool.activate(sequence);
      previous?.repository.compact();
      entry = current;
    } else if (target === this.target) return;
    this.direction = switched ? (progress > 0.5 ? -1 : 1) : (target > this.target ? 1 : -1);
    this.target = target;

    // At the cave, sky and city holds we only need the exact still. The
    // proximity observer starts the rolling window before a flight begins.
    entry.repository.prepare(target, this.direction, target === 0 || target === sequence.frameCount - 1);
    this.present();
  }

  prewarmSequence(sequence: FrameSequenceDefinition, progress: number) {
    const repo = this.pool.prewarm(sequence).repository;
    const active = repo === this.pool.getActive()?.repository;
    const target = active ? this.target : frameIndexForProgress(progress, sequence.frameCount);
    repo.prepare(target, target === sequence.frameCount - 1 ? -1 : 1);
  }

  setPortalOffset(offset: number) {
    const y = Math.max(0, Math.round(offset));
    if (y === this.offset) return;
    this.offset = y;
    this.canvas.style.transform = `translate3d(0,${y}px,0)`;
  }

  redraw() {
    if (this.visual) this.paint(this.visual);
    else this.present();
  }

  dispose() {
    cancelAnimationFrame(this.paintRequest);
    cancelAnimationFrame(this.resizeRequest);
    this.resize.disconnect();
    this.pool.dispose();
    this.visual = undefined;
  }
}

export const SequenceCanvas = forwardRef<SequenceCanvasHandle, SequenceCanvasProps>(
  function SequenceCanvas({ sequence, className }, ref) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const player = useRef<Player | null>(null);
    useLayoutEffect(() => {
      const next = new Player(canvas.current!);
      player.current = next;
      next.activateSequence(sequence, 0);
      return () => {
        next.dispose();
        player.current = null;
      };
    }, [sequence]);
    useImperativeHandle(ref, () => ({
      activateSequence: (def, progress) => player.current?.activateSequence(def, progress),
      prewarmSequence: (def, progress) => player.current?.prewarmSequence(def, progress),
      setPortalOffset: offset => player.current?.setPortalOffset(offset),
      redraw: () => player.current?.redraw(),
    }), []);
    return <canvas className={className} ref={canvas} aria-hidden="true" />;
  },
);
