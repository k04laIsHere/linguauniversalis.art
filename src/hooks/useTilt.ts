import { useRef, type PointerEvent } from 'react';
import { useReducedMotion } from './useReducedMotion';

/** The containing button stays still. Only its print tilts beneath a fine pointer. */
export function useTilt(strength = 6) {
  const reduced = useReducedMotion();
  const bounds = useRef<DOMRect | null>(null);

  function reset(event: PointerEvent<HTMLElement>) {
    bounds.current = null;
    event.currentTarget.style.removeProperty('--tilt-x');
    event.currentTarget.style.removeProperty('--tilt-y');
  }
  function move(event: PointerEvent<HTMLElement>) {
    if (reduced || (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return;
    const element = event.currentTarget;
    const box = bounds.current ??= element.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - .5;
    const y = (event.clientY - box.top) / box.height - .5;
    element.style.setProperty('--tilt-x', (-y * strength).toFixed(1) + 'deg');
    element.style.setProperty('--tilt-y', (x * strength).toFixed(1) + 'deg');
  }
  return { onPointerEnter: move, onPointerMove: move, onPointerLeave: reset, onPointerCancel: reset };
}
