import { useEffect, useState, type RefObject } from 'react';

/**
 * Translate a single, pre-painted falloff over the stone. The layer is twice
 * the viewport size, so centering it at any pointer position covers the wall.
 * No layout reads on pointermove and no animation loop while at rest.
 */
export function useViewportFlashlight(
  cave: RefObject<HTMLElement>,
  shade: RefObject<HTMLElement>,
  enabled: boolean,
) {
  const [sensor, setSensor] = useState<'off' | 'on' | 'unavailable' | 'insecure'>('off');
  const supported = enabled && (navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches);
  const motion = supported && window.isSecureContext && sensor === 'on';
  const toggle = async () => {
    if (!window.isSecureContext) return setSensor(sensor === 'insecure' ? 'off' : 'insecure');
    if (motion) return setSensor('off');
    const orientation = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<string>;
    };
    try {
      const permission = await orientation?.requestPermission?.();
      setSensor(!permission || permission === 'granted' ? 'on' : 'unavailable');
    } catch {
      setSensor('unavailable');
    }
  };
  useEffect(() => {
    const section = cave.current;
    const layer = shade.current;
    if (!section || !layer || !enabled) return;

    let active = false;
    let frame = 0;
    let previousTime = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let x = width * .5;
    let y = height * .38;
    let goalX = x;
    let goalY = y;

    const paint = () => {
      layer.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px),calc(-50% + ${y.toFixed(1)}px),0)`;
    };
    const step = (now: number) => {
      frame = 0;
      const elapsed = previousTime ? Math.min(60, now - previousTime) : 16;
      previousTime = now;
      const mix = 1 - Math.exp(-elapsed / 86);
      x += (goalX - x) * mix;
      y += (goalY - y) * mix;
      if (Math.abs(x - goalX) + Math.abs(y - goalY) > .45) {
        frame = requestAnimationFrame(step);
      } else {
        x = goalX;
        y = goalY;
        previousTime = 0;
      }
      paint();
    };
    const aim = (nextX: number, nextY: number) => {
      goalX = nextX;
      goalY = nextY;
      if (active && !frame) frame = requestAnimationFrame(step);
    };
    let calibration: { pitch: number; roll: number; angle: number; gravity: boolean } | undefined;
    let pending = 0;
    const steer = (beta: number, gamma: number, gravity: boolean) => {
      if (!Number.isFinite(beta) || !Number.isFinite(gamma) || !active || document.hidden || document.querySelector('dialog[open]')) return;
      clearTimeout(pending);
      const angle = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180;
      if (!calibration || calibration.angle !== angle || calibration.gravity !== gravity) {
        calibration = { pitch: beta, roll: gamma, angle, gravity };
      }
      const dx = (gamma - calibration.roll + 540) % 360 - 180;
      const dy = (beta - calibration.pitch + 540) % 360 - 180;
      const fit = (n: number) => Math.max(.04, Math.min(.96, n));
      // Invert in screen coordinates for both fused angles and gravity.
      aim(width * fit(.5 - (dx * Math.cos(angle) + dy * Math.sin(angle)) / 44),
        height * fit(.38 - (dy * Math.cos(angle) - dx * Math.sin(angle)) / 52));
    };
    const orient = ({ beta, gamma }: DeviceOrientationEvent) => {
      if (beta !== null && gamma !== null) steer(beta, gamma, false);
    };
    // Some Android devices provide acceleration but no usable orientation.
    // Prefer the fused angles as soon as they become available.
    const gravity = ({ accelerationIncludingGravity: a }: DeviceMotionEvent) => {
      if (calibration?.gravity === false || !a || a.x === null || a.y === null || a.z === null) return;
      const norm = Math.hypot(a.x, a.y, a.z);
      if (norm < 7 || norm > 13) return;
      steer(Math.atan2(-a.y, a.z) * 180 / Math.PI, Math.asin(a.x / norm) * 180 / Math.PI, true);
    };
    const watch = () => {
      window.removeEventListener('deviceorientation', orient);
      window.removeEventListener('devicemotion', gravity);
      clearTimeout(pending);
      calibration = undefined;
      if (!motion || !active || document.hidden) return;
      window.addEventListener('deviceorientation', orient, { passive: true });
      window.addEventListener('devicemotion', gravity, { passive: true });
      pending = window.setTimeout(() => setSensor('unavailable'), 5000);
    };
    const reset = () => aim(width * .5, height * .38);
    const onPointer = (event: PointerEvent) => {
      if (!active || !event.isPrimary || document.querySelector('dialog[open]')) return;
      const touchMove = event.pointerType === 'touch' && event.type === 'pointermove';
      aim(event.clientX, touchMove ? goalY : event.clientY);
    };
    const onLeave = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') reset();
    };
    const resize = () => {
      if (window.innerWidth === width && matchMedia('(pointer: coarse)').matches) return;
      width = window.innerWidth;
      height = window.innerHeight;
      reset();
    };
    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      watch();
      if (!active) {
        cancelAnimationFrame(frame);
        frame = 0;
        previousTime = 0;
        layer.style.willChange = 'auto';
      } else {
        layer.style.willChange = 'transform';
        paint();
      }
    });
    observer.observe(section);
    document.addEventListener('visibilitychange', watch);
    paint();
    section.addEventListener('pointerdown', onPointer, { passive: true });
    section.addEventListener('pointermove', onPointer, { passive: true });
    section.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('visibilitychange', watch);
      window.removeEventListener('deviceorientation', orient);
      window.removeEventListener('devicemotion', gravity);
      clearTimeout(pending);
      section.removeEventListener('pointerdown', onPointer);
      section.removeEventListener('pointermove', onPointer);
      section.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', resize);
      layer.style.removeProperty('will-change');
      layer.style.removeProperty('transform');
    };
  }, [cave, shade, enabled, motion]);
  return { supported, sensor, toggle };
}
