import { useLayoutEffect } from 'react';
import { readRoute, sectionHash, writeHash, type ViewMode } from '../contexts/ViewModeContext';
import { prefersReducedMotion } from '../hooks/useReducedMotion';

function position(id: string, animate: boolean, focus = false) {
  const top = id === 'archive' || id === 'immersive' || !id;
  const el = document.getElementById(id);
  if (!el && !top) return;
  const distance = top ? window.scrollY : Math.abs(el!.getBoundingClientRect().top);
  // Don't race through multiple chapters or decode both flights for a menu jump.
  const behavior = animate && distance < window.innerHeight * 2 && !prefersReducedMotion()
    ? 'smooth' : 'instant';
  if (top) window.scrollTo({ top: 0, behavior });
  else el!.scrollIntoView({ block: 'start', behavior });
  if (focus && el) {
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
  }
}

export function scrollToId(id: string) {
  const hash = sectionHash(id, readRoute().mode);
  writeHash(hash);
  // The mobile menu may be closing or a different artist's filter clearing.
  // Measure once that render has committed and the document can scroll again.
  requestAnimationFrame(() => {
    if (location.hash === hash) position(id, true, true);
  });
}

/** Resolve deep links after this mode's layout is ready. Save the exact point
 * in the catalogue so a native fragment jump cannot displace it on Back. */
export function useSectionNavigation(mode: ViewMode) {
  useLayoutEffect(() => {
    let frame = 0;
    const visit = (event?: HashChangeEvent) => {
      cancelAnimationFrame(frame);
      const route = readRoute();
      if (route.mode !== mode) return;
      const y = history.state?.exhibitionY;
      if (Number.isFinite(y)) {
        window.scrollTo({ top: y, behavior: 'instant' });
        return;
      }
      if (event) {
        const old = readRoute(new URL(event.oldURL).hash);
        if (old.anchor === route.anchor && old.mode === route.mode) return;
      }
      position(route.anchor, false);
    };
    const onHashChange = (event: HashChangeEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => visit(event));
    };
    visit();
    window.addEventListener('hashchange', onHashChange);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [mode]);
}
