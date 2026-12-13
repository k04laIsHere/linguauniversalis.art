import { useRef, type Touch, type TouchEvent } from 'react';

/** Leave native vertical scrolling and pinch zoom alone. */
export function useSwipe(previous: () => void, next: () => void) {
  const origin = useRef<Touch | null>(null);
  return {
    onTouchStart(event: TouchEvent) {
      origin.current = event.touches.length === 1 ? event.touches[0] : null;
    },
    onTouchCancel() {
      origin.current = null;
    },
    onTouchEnd(event: TouchEvent) {
      const start = origin.current;
      origin.current = null;
      if (!start || event.touches.length || (window.visualViewport?.scale ?? 1) > 1) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx > 0 ? previous : next)();
    },
  };
}
