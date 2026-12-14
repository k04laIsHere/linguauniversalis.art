import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRoute } from '../../contexts/ViewModeContext';
import { galleryWorks, type GalleryWork } from '../../content/galleryManifest';
import { teamMembers, type TeamMember } from '../../content/teamData';
import { artistInfo, featured, folio, memberByName, workInfo } from '../../content/exhibition';
import { useI18n } from '../../i18n/useI18n';
import { exhibition } from '../../i18n/exhibition';
import { useSwipe } from '../../hooks/useSwipe';
import { closePanel, openPanel, openArtist, openArtwork, artworkOrigin, clearArtworkOrigin } from '../../utils/panels';
import { prefersReducedMotion } from '../../hooks/useReducedMotion';
import { TurningPrint } from '../TurningPrint';
import { Picture } from '../Picture';
import { Dialog } from '../Dialog';
import { Icon } from '../Marks';
import styles from './GalleryLightbox.module.css';

function Declaration() {
  const { t: { declaration: d } } = useI18n();
  return (
    <article className={styles.reading} data-declaration>
      <header data-arrive>
      <span className={styles.kicker}>{d.title}</span>
      <h2>{d.projectTitle}</h2>
      </header>
      <div data-arrive>
      <p>{d.projectDescription}</p>
      <p><strong>{d.goalTitle}</strong> {d.goalDescription}</p>
      <h3>{d.fragmentationTitle}</h3>
      <p>{d.fragmentationDescription}</p>
      <h3>{d.artistsTitle}</h3>
      <p>{d.artistsDescription}</p>
      <p>{d.visitDescription}</p>
      <p className={styles.signature}>{d.messageDescription}</p>
      </div>
    </article>
  );
}

function Biography({ member, portrait }: { member: TeamMember; portrait?: string }) {
  const { lang } = useI18n();
  const copy = exhibition[lang];
  const info = artistInfo(member, lang);
  return (
    <article className={styles.reading}>
      <header className={styles.byline}>
        <Picture data-portrait className={styles.portrait} src={portrait || member.photoSrc} alt="" sizes="125px" loading="eager" />
        <div data-arrive>
          <span className={styles.kicker}>{info.country}</span>
          <h2>{info.fullName}</h2>
        </div>
      </header>
      <p data-arrive className={styles.intro}>{info.blurb}</p>
      <div data-arrive className={styles.plates}>
        {galleryWorks.filter(work => work.artist === member.name).map(work => (
          <button data-plate={work.id} key={work.id} onClick={e => openArtwork(work.id, e.currentTarget, 'artist')}>
            <Picture src={work.src} alt={workInfo(work, lang).title} sizes="145px" />
          </button>
        ))}
      </div>
      <div data-arrive><h3>{copy.biography}</h3>
      <p>{info.bio}</p>
      {info.vision && <><h3>{copy.vision}</h3><p>{info.vision}</p></>}
      {!!info.exhibitions?.length && (
        <>
          <h3>{copy.exhibitions}</h3>
          <ul>{info.exhibitions.map((item, i) => <li key={i}>{item}</li>)}</ul>
        </>
      )}</div>
    </article>
  );
}

type Selection = { work: GalleryWork; album: GalleryWork[] };
type Origin = ReturnType<typeof artworkOrigin>;

function Artwork({ work, album, source, active }: Selection & {
  source: Origin; active: boolean;
}) {
  const { lang } = useI18n();
  const copy = exhibition[lang];
  const [current, show] = useState(work);
  const { artist, title, medium, story } = workInfo(current, lang);
  const member = memberByName.get(current.artist);
  const page = album.indexOf(work);
  const [zoom, setZoom] = useState(false);
  const direction = useRef(1);
  const viewport = useRef<HTMLDivElement>(null);
  const details = useRef<HTMLElement>(null);
  const offset = useRef({ x: 0, y: 0 });
  const pan = (dx: number, dy: number) => {
    const area = viewport.current!;
    if (dx || dy) area.dataset.panning = '';
    const image = area.querySelector('img:not([data-print=waiting])');
    if (!(image instanceof HTMLImageElement)) return;
    if (!image?.naturalWidth) return;
    const scale = 2.45 * Math.min(image.clientWidth / image.naturalWidth, image.clientHeight / image.naturalHeight);
    const clamp = (n: number, room: number) => Math.sign(n) * Math.min(Math.abs(n), Math.max(0, room / 2));
    const x = clamp(offset.current.x + dx, image.naturalWidth * scale - area.clientWidth);
    const y = clamp(offset.current.y + dy, image.naturalHeight * scale - area.clientHeight);
    offset.current = { x, y };
    area.style.setProperty('--shift-x', x + 'px');
    area.style.setProperty('--shift-y', y + 'px');
  };
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const step = (n: number) => {
    direction.current = n;
    openPanel('work', album[(page + n + album.length) % album.length].id);
  };
  const swipe = useSwipe(() => step(-1), () => step(1));

  useLayoutEffect(() => {
    setZoom(false);
    details.current?.scrollTo(0, 0);
    drag.current = null;
  }, [work.id]);

  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    offset.current = { x: 0, y: 0 };
    delete el.dataset.panning;
    drag.current = null;
    el.style.removeProperty('--shift-x');
    el.style.removeProperty('--shift-y');
    if (!zoom) return;
    const observer = new ResizeObserver(() => pan(0, 0));
    observer.observe(el);
    return () => observer.disconnect();
  }, [zoom, work.id]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      if (zoom) {
        if (e.key.startsWith('Arrow')) {
          e.preventDefault();
          pan(e.key === 'ArrowLeft' ? 52 : e.key === 'ArrowRight' ? -52 : 0,
            e.key === 'ArrowUp' ? 52 : e.key === 'ArrowDown' ? -52 : 0);
        }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        step(e.key === 'ArrowRight' ? 1 : -1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className={styles.viewer}>
      <div className={styles.stage} {...(zoom ? {} : swipe)}>
        <div data-arrive className={styles.sequence}>
          {album === featured ? copy.featured : copy.collection} <span>·</span> {folio(album.indexOf(current) + 1)} / {folio(album.length)}
        </div>
        <div className={zoom ? styles.zoom : styles.viewport} data-plane data-presented={current.id} ref={viewport} tabIndex={zoom ? 0 : -1}>
          <button
            onPointerDown={e => {
              if (!zoom || !e.isPrimary || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY, moved: false };
            }}
            onPointerMove={e => {
              const point = drag.current;
              if (!point || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const dx = point.x - e.clientX;
              const dy = point.y - e.clientY;
              if (!point.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
              pan(-dx, -dy);
              drag.current = { x: e.clientX, y: e.clientY, moved: true };
            }}
            onClick={e => {
              if (e.detail === 0 || !drag.current?.moved) setZoom(!zoom);
              drag.current = null;
            }}
            aria-label={zoom ? copy.zoomOut : copy.zoomIn}>
            <TurningPrint src={work.src} full frozen={!active} alt={workInfo(work, lang).title} direction={direction.current}
              onPresented={() => show(work)}
              preview={source?.id === work.id ? source.src : undefined} />
          </button>
        </div>
        <div data-arrive className={styles.navigation}>
          <button onClick={() => step(-1)} aria-label={copy.prevWork}><Icon name="arrow" angle={180} /></button>
          <button onClick={() => setZoom(!zoom)} aria-label={zoom ? copy.zoomOut : copy.zoomIn}><Icon name={zoom ? 'minus' : 'plus'} /></button>
          <button onClick={() => step(1)} aria-label={copy.nextWork}><Icon name="arrow" /></button>
        </div>
      </div>
      <article data-arrive className={styles.details} ref={details} tabIndex={0}>
        <span className={styles.kicker}>{artist}</span>
        <h2 aria-live="polite">{title}</h2>
        <span className={styles.medium}>{[medium, current.year, current.size].filter(Boolean).join(' · ')}</span>
        {member && <button className={styles.bioLink} onClick={e => openArtist(member.id, e.currentTarget)}>
          <Picture src={member.photoSrc} sizes="42px" alt="" />
          {copy.about}<Icon name="plus" size={16} />
        </button>}
        {story && <><h3>{copy.story}</h3><p>{story}</p></>}
      </article>
    </div>
  );
}

// Match the painted rectangle inside object-fit: contain, including the
// letterboxing in a square mobile mount or a landscape exhibition wall.
function fitPrint(from: DOMRect, to: DOMRect, picture: HTMLImageElement, portrait: boolean) {
  if (!to.width || !to.height || !picture.naturalHeight || !picture.naturalWidth) return 'none';
  const ratio = picture.naturalWidth / picture.naturalHeight;
  const scale = portrait ? from.width / to.width : Math.min(from.width, from.height * ratio) / Math.min(to.width * .94, to.height * ratio);
  const dx = from.x + from.width / 2 - to.x - to.width / 2;
  const dy = from.y + from.height / 2 - to.y - to.height / 2;
  return `translate3d(${dx}px,${dy}px,0) scale(${scale})`;
}

type Screen =
  | { kind: 'work'; work: GalleryWork; album: GalleryWork[] }
  | { kind: 'artist'; member: TeamMember }
  | { kind: 'declaration' };
type Layer = { level: number; screen: Screen };
type Phase = 'active' | 'covered' | 'leaving';

function ScreenLayer({ screen, level, phase, finish }: Layer & {
  phase: Phase; finish: (level: number) => void;
}) {
  const id = screen.kind === 'work' ? screen.work.id : screen.kind === 'artist' ? screen.member.id : '';
  const [source] = useState(() => artworkOrigin(id));
  const root = useRef<HTMLDivElement>(null);
  const planeMotion = useRef<Animation>();
  const arrivals = useRef<Animation[]>([]);
  const focus = useRef<HTMLElement | null>(null);
  const isReader = screen.kind !== 'work';

  useLayoutEffect(() => {
    clearArtworkOrigin();
    const el = root.current!;
    const dialog = el.closest('dialog')!;
    if (!dialog.open) dialog.showModal();
    const target = el.querySelector<HTMLElement>('[data-plane], [data-portrait]');
    if (source) source.element.style.opacity = '0';
    if (!prefersReducedMotion()) {
      const duration = el.closest('.mode-immersive') ? 660 : 510;
      if (target) {
        const to = target.getBoundingClientRect();
        const start = source ? fitPrint(source.rect, to, source.element, isReader) :
          'translate3d(0,18px,0) scale(.91)';
        planeMotion.current = target.animate([
          { transform: start, opacity: source ? 1 : 0 },
          { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 },
        ], { duration, easing: 'cubic-bezier(.29,.06,.13,1)', fill: 'both' });
      }
      arrivals.current = Array.from(el.querySelectorAll<HTMLElement>('[data-arrive]'), (item, index) =>
        item.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }],
          { duration: 430, delay: 105 + 57 * index, easing: 'cubic-bezier(.2,.65,.18,1)', fill: 'backwards' }));
    }
    return () => {
      if (source) source.element.style.removeProperty('opacity');
      planeMotion.current?.cancel();
      arrivals.current.forEach(animation => animation.cancel());
    };
  }, [source, isReader]);

  useLayoutEffect(() => {
    const el = root.current!;
    if (phase === 'covered' && el.contains(document.activeElement)) {
      focus.current = document.activeElement as HTMLElement;
    }
    el.inert = phase !== 'active';
    if (phase === 'active') {
      (focus.current ?? el.closest('dialog')!.querySelector<HTMLElement>('.dialog-close'))?.focus({preventScroll: true});
      focus.current = null;
    }
  }, [phase]);

  useLayoutEffect(() => {
    if (phase !== 'leaving') return;
    if (prefersReducedMotion()) return finish(level);
    const el = root.current!;
    const plane = planeMotion.current;
    const target = el.querySelector<HTMLElement>('[data-plane], [data-portrait]');
    const shown = target?.dataset.presented ?? id;
    const origin = source?.element;
    // On a switch, return to the new print if it is on the same visible wall.
    const wall = origin?.closest('[data-screen=artist], [data-artist]');
    const destination = source?.id === shown ? origin : wall?.querySelector<HTMLImageElement>(
      `[data-plate="${shown}"] img, [data-work="${shown}"] img`);
    const rect = destination?.getBoundingClientRect();
    const effects: Animation[] = [];
    // Never rewind a finished animation or let a pending decode retarget it.
    // Read the *painted* pose once, even halfway through the opening.
    const pose = target && getComputedStyle(target).transform;
    const opacity = target && getComputedStyle(target).opacity;
    const progress = Number(plane?.effect?.getComputedTiming().progress ?? 1);
    plane?.cancel();
    origin?.style.removeProperty('opacity');
    const to = target?.getBoundingClientRect();
    const turning = target?.querySelector('[data-print=in], [data-print=out]');
    let exit: Animation;
    if (target && pose && to?.width && to.height && destination?.naturalWidth && rect?.width && rect.height &&
        rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth &&
        el.scrollTop < 2 && !turning && !target.classList.contains(styles.zoom)) {
      const duration = Math.round(180 + 200 * progress);
      const end = fitPrint(rect, to, destination, isReader);
      // Let the real thumbnail take over while the moving image is still
      // covering it. This hides small differences in crop, tilt and resolution.
      effects.push(destination.animate([{opacity: 0}, {opacity: getComputedStyle(destination).opacity}],
        {delay: duration * .72, duration: duration * .12, fill: 'backwards'}));
      effects.push(target.animate([{transform: pose}, {transform: end}],
        {duration, easing: 'cubic-bezier(.32,0,.16,1)', fill: 'forwards'}));
      exit = target.animate([{opacity: 1}, {opacity: 0}],
        {delay: duration * .8, duration: duration * .2, fill: 'forwards'});
      const items = Array.from(el.querySelectorAll<HTMLElement>('[data-arrive]'), item => {
        const { opacity, transform } = getComputedStyle(item);
        return {item, opacity, transform};
      });
      items.forEach(({item, opacity, transform}, index) => {
        arrivals.current[index]?.cancel();
        effects.push(item.animate([{opacity, transform}, {opacity: 0, transform: 'translateY(16px)'}],
          {delay: isReader ? (items.length - index - 1) * duration * .08 : 0,
           duration: duration * .45, fill: 'both', easing: 'ease-in'}));
      });
    } else {
      // No single, visible destination (deep link, zoom or two prints crossing).
      // Hold the exact current frame while the previous screen comes through.
      if (target && pose && opacity) effects.push(target.animate([{transform: pose, opacity}, {transform: pose, opacity}],
        {duration: 230, fill: 'both'}));
      exit = el.animate([{opacity: getComputedStyle(el).opacity}, {opacity: 0}],
        {duration: 230, easing: 'ease-out', fill: 'forwards'});
    }
    exit.onfinish = () => finish(level);
    return () => {
      exit.onfinish = null;
      exit.cancel();
      effects.forEach(effect => effect.cancel());
    };
  }, [phase, finish, source, id, level, isReader]);

  return (
    <div ref={root} className={styles.screen} tabIndex={isReader ? 0 : -1} data-state={phase} data-screen={screen.kind}>
      {screen.kind === 'artist' ? <Biography member={screen.member} portrait={source?.src} /> :
        screen.kind === 'declaration' ? <Declaration /> :
        <Artwork {...screen} source={source} active={phase === 'active'} />}
    </div>
  );
}

export function GalleryLightbox() {
  const { params } = useRoute();
  const { t, lang } = useI18n();
  const member = teamMembers.find(person => person.id === params.get('bio'));
  const work = galleryWorks.find(entry => entry.id === params.get('work'));
  const declaration = params.has('declaration');
  const level = work || member || declaration ? (history.state?.level ?? 0) : -1;
  const [layers, setLayers] = useState<Layer[]>([]);
  const series = params.get('series');
  const artist = series === 'artist' ? work?.artist : params.get('artist');

  useLayoutEffect(() => {
    if (level < 0) return;
    const filtered = series === 'featured' ? featured : galleryWorks.filter(entry => entry.artist === artist);
    const screen: Screen = member ? {kind: 'artist', member} : work ?
      {kind: 'work', work, album: filtered.includes(work) ? filtered : galleryWorks} : {kind: 'declaration'};
    // A parent stays mounted and inert. Its scroll, zoom, decoded images and
    // focus survive a visit to a child, including browser Back and Forward.
    setLayers(old => [...old.filter(item => item.level !== level), { level, screen }].sort((a,b) => a.level - b.level));
  }, [work, member, level, series, artist]);

  const finish = useCallback((n: number) => setLayers(old => old.filter(item => item.level !== n)), []);
  const title = member ? artistInfo(member, lang).name : work ? workInfo(work, lang).title : t.declaration.title;
  const showing = level >= 0;
  useLayoutEffect(() => {
    if (!showing) return;
    const app = document.querySelector<HTMLElement>('.appRoot')!;
    app.dataset.viewing = '';
    return () => { delete app.dataset.viewing; };
  }, [showing]);

  if (!layers.length) return null;
  return (
    <Dialog close={showing ? closePanel : () => {}} title={title} className={styles.frame}>
      {layers.map(layer => (
        <ScreenLayer key={layer.level + layer.screen.kind} {...layer} finish={finish}
          phase={layer.level === level ? 'active' : layer.level > level ? 'leaving' : 'covered'} />
      ))}
    </Dialog>
  );
}
