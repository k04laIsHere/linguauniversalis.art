import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ScrollTrigger } from '../animation/gsap';
import { Dialog } from '../components/Dialog';
import { EventRecord } from '../components/EventRecord';
import { Icon, Seed } from '../components/Marks';
import { Picture } from '../components/Picture';
import { events } from '../content/eventsData';
import { folio } from '../content/exhibition';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSwipe } from '../hooks/useSwipe';
import { useTilt } from '../hooks/useTilt';
import { useI18n } from '../i18n/useI18n';
import { exhibition } from '../i18n/exhibition';
import styles from './Events.module.css';

// A title plate separates the two records in the photographic sequence.
const plates = events.flatMap((item, eventIndex) =>
  (eventIndex ? ['', ...item.images] : item.images).map(src => ({ item, src }))
);
const last = plates.length - 1;
const small = window.matchMedia('(max-height: 490px), (max-width: 760px) and (max-height: 580px)');
const subscribe = (fn: () => void) => {
  small.addEventListener('change', fn);
  return () => small.removeEventListener('change', fn);
};

/** Native sticky handles the pin. Only a change of photograph updates React.
 * CSS interpolates the stack's transforms, including a reversal mid-transition. */
function EventSequence() {
  const { t, lang } = useI18n();
  const copy = exhibition[lang];
  const root = useRef<HTMLElement>(null);
  const distance = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [details, setDetails] = useState<typeof events[number] | null>(null);
  const { item, src } = plates[active];
  const suffix = lang === 'ru' ? 'Ru' : lang === 'es' ? 'Es' : 'En';
  const title = item[`title${suffix}`];
  const tilt = useTilt(6);

  useLayoutEffect(() => {
    let index = -1;
    const position = (self: ScrollTrigger) => {
      const next = Math.round(self.progress * last);
      if (index === next) return;
      index = next;
      setActive(next);
    };
    const trigger = ScrollTrigger.create({
      trigger: root.current,
      start: 'top top',
      end: () => '+=' + distance.current!.offsetHeight,
      onRefresh: position,
      onUpdate: position,
    });
    return () => trigger.kill();
  }, []);

  const step = (direction: number) => {
    const index = active + direction;
    if (index < 0 || index > last) return;
    const start = root.current!.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: start + distance.current!.offsetHeight * index / last, behavior: 'smooth' });
  };
  const swipe = useSwipe(() => step(-1), () => step(1));

  return (
    <section className={styles.root} id="events" ref={root} aria-labelledby="events-heading">
      <div className={styles.pin}>
        <div className={styles.layout}>
          <h2 id="events-heading">{t.events.title}</h2>
          <div className={styles.story} key={item.id}>
            <p className={styles.date}>{item[`date${suffix}`]}</p>
            <h3>{title}</h3>
            <p className={styles.venue}>{item[`location${suffix}`]}</p>
          </div>

          <button className={styles.explore} onClick={() => setDetails(item)}>
            {t.events.explore} <Icon name="plus" size={17} />
          </button>

          <button className={styles.scene} {...swipe} {...tilt}
            aria-label={t.events.explore + ' · ' + title} onClick={() => setDetails(item)}>
            {plates.map(({ src, item }, i) => {
              const delta = i - active;
              const depth = Math.min(2, Math.max(-1, delta));
              const visible = depth >= 0 && delta <= 2 && (delta === 0 || !!src);
              return (
                <span key={i} data-hover-plate aria-hidden="true" className={styles.plate}
                  style={{
                    zIndex: last - i,
                    transform: `translate3d(${Math.abs(depth) * 8}%,${-Math.abs(depth) * 7}%,${-depth * 275}px) rotateY(${-depth * 6}deg)`,
                    opacity: visible ? 1 - depth * .45 : 0,
                  }}>
                  {src ? <span className={styles.print}>
                    <Picture src={src} alt="" sizes="(max-width: 760px) 89vw, 50vw" />
                  </span> : <span className={styles.gate}>
                    <Seed size={52} />
                    <span>{item[`desc${suffix}`]}</span>
                  </span>}
                </span>
              );
            })}
          </button>

          <div className={styles.steps}>
            <div className={styles.counter} aria-live="polite" aria-atomic="true">
              {folio(active + 1)} <i /> {folio(plates.length)}
              <span className={styles.sr}>{title} {src && item.images.indexOf(src) + 1}</span>
            </div>
            <button aria-label={copy.back} onClick={() => step(-1)} disabled={active === 0}>
              <Icon name="arrow" angle={180} />
            </button>
            <button aria-label={copy.next} onClick={() => step(1)} disabled={active === last}>
              <Icon name="arrow" />
            </button>
          </div>
        </div>
      </div>
      <div ref={distance} aria-hidden="true" style={{ height: `calc(${last} * clamp(345px, 50svh, 650px))` }} />
      {details && (
        <Dialog className={styles.detail} close={() => setDetails(null)} title={details[`title${suffix}`]}>
          <div data-event-modal><EventRecord item={details} inset /></div>
        </Dialog>
      )}
    </section>
  );
}

export function Events() {
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const compact = useSyncExternalStore(subscribe, () => small.matches);
  if (!reduced && !compact) return <EventSequence />;
  return (
    <section id="events" className={styles.records}>
      <div>
        <h2>{t.events.title}</h2>
        {events.map(item => <EventRecord key={item.id} item={item} />)}
      </div>
    </section>
  );
}
