import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { loadImmersion } from '../loadImmersion';
import { prefersReducedMotion } from '../hooks/useReducedMotion';

export type ViewMode = 'immersive' | 'gallery';
const journey = new Set(['immersive', 'cave', 'ancient', 'exitFlight', 'team', 'natureUrban', 'gallery']);

export function readRoute(hash = window.location.hash) {
  const [anchor, query] = hash.slice(1).split('?');
  const params = new URLSearchParams(query);
  const mode: ViewMode = journey.has(anchor) || params.get('mode') === 'immersive' ? 'immersive' : 'gallery';
  return { anchor, params, mode };
}

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener);
  window.addEventListener('exhibition-route', listener);
  return () => {
    window.removeEventListener('hashchange', listener);
    window.removeEventListener('exhibition-route', listener);
  };
}

export function useRoute() {
  return readRoute(useSyncExternalStore(subscribe, () => window.location.hash));
}

export function writeHash(hash: string, replace = false, state: unknown = null) {
  if (window.location.hash === hash) return;
  if (replace) window.history.replaceState(state, '', hash);
  else {
    history.replaceState({ ...history.state, exhibitionY: window.scrollY }, '');
    history.pushState(state, '', hash);
  }
  window.dispatchEvent(new Event('exhibition-route'));
}

export function sectionHash(id: string, mode: ViewMode) {
  return '#' + id + (mode === 'immersive' && !journey.has(id) ? '?mode=immersive' : '');
}

/** Start on the selected print. Never swap a Suspense fallback inside a
 * captured transition. A cold or slow import gets the plain loading view. */
async function setMode(mode: ViewMode) {
  const hash = window.location.hash;
  const visit = () => writeHash(mode === 'gallery' ? '#archive' : '#immersive');
  if (!document.startViewTransition || prefersReducedMotion() || document.hidden) return visit();
  if (mode === 'immersive') {
    const loaded = await Promise.race([
      loadImmersion().then(() => true, () => false),
      new Promise<false>(resolve => window.setTimeout(() => resolve(false), 160)),
    ]);
    if (window.location.hash !== hash) return;
    if (!loaded) return visit();
  }
  const root = document.documentElement;
  const print = document.querySelector('[data-cover]')?.getBoundingClientRect();
  const center = print && print.top + print.height * .48;
  const origin = print && center && center > 0 && center < innerHeight
    ? `${print.left + print.width / 2}px ${center}px` : '50% 42%';
  root.style.setProperty('--aperture', origin);
  const transition = document.startViewTransition(() => flushSync(visit));
  void transition.finished.then(() => root.style.removeProperty('--aperture'));
}

const ViewModeContext = createContext<ViewMode>('gallery');

export function ViewModeProvider({ children }: { children: ReactNode }) {
  const { mode } = useRoute();
  useEffect(() => {
    if (!window.location.hash) writeHash('#archive', true);
  }, []);
  return <ViewModeContext.Provider value={mode}>{children}</ViewModeContext.Provider>;
}

export function useViewMode() {
  const mode = useContext(ViewModeContext);
  return { mode, setMode, toggleMode: () => setMode(mode === 'gallery' ? 'immersive' : 'gallery') };
}
