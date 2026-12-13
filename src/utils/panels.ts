import { readRoute, writeHash } from '../contexts/ViewModeContext';

type Panel = 'bio' | 'work' | 'declaration';

// Capture the visible print before the dialog locks scroll or replaces a bio.
// A caption can supply the print button as its source too.
let origin: { id: string; element: HTMLImageElement; src: string; rect: DOMRect } | undefined;

function remember(id: string, source: Element) {
  const image = source.querySelector<HTMLImageElement>('img:not([alt=""])') ?? source.querySelector('img');
  origin = image?.naturalWidth ? { id, element: image, src: image.currentSrc || image.src, rect: image.getBoundingClientRect() } : undefined;
}

export function openArtist(id: string, source: Element) {
  remember(id, source);
  openPanel('bio', id);
}

export function openArtwork(id: string, source: Element, series?: 'featured' | 'artist') {
  remember(id, source);
  openPanel('work', id, series);
}

export function artworkOrigin(id: string) {
  return origin?.id === id ? origin : undefined;
}

export function clearArtworkOrigin() { origin = undefined; }

function withoutPanel(params: URLSearchParams) {
  for (const key of ['work', 'bio', 'declaration', 'series']) params.delete(key);
}

function hashWith(anchor: string, params: URLSearchParams) {
  return '#' + anchor + (params.toString() ? '?' + params : '');
}

// A new screen adds a history entry. Paging within a series replaces only that screen.
export function openPanel(panel: Panel, id = '1', series?: 'featured' | 'artist') {
  const { anchor, params } = readRoute();
  const nested = params.has('work') || params.has('bio') || params.has('declaration');
  const replace = params.has(panel);
  const level = nested ? (history.state?.level ?? 0) + 1 : 0;
  const album = series ?? params.get('series');
  withoutPanel(params);
  params.set(panel, id);
  if (panel === 'work' && album) params.set('series', album);
  writeHash(hashWith(anchor || 'archive', params), replace,
    replace ? history.state : { viewer: true, level, exhibitionY: window.scrollY });
}

export function closePanel() {
  if (history.state?.viewer) {
    history.back();
    return;
  }
  const { anchor, params } = readRoute();
  withoutPanel(params);
  writeHash(hashWith(anchor, params), true);
}
