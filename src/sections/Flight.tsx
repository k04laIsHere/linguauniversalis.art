import { forwardRef, useEffect, useRef, useState } from 'react';
import { Icon } from '../components/Marks';
import { useI18n } from '../i18n/useI18n';
import { exhibition } from '../i18n/exhibition';
import { useReducedMotion } from '../hooks/useReducedMotion';
import styles from './Flight.module.css';

type FlightProps = { id: 'exitFlight' | 'natureUrban' };

/** Opt-in playback drives the very same scroll position as a finger or wheel.
 * Never prevent a native gesture. Return control on its first event. */
function Playback({ id }: FlightProps) {
  const { lang } = useI18n();
  const copy = exhibition[lang];
  const [playing, setPlaying] = useState(false);
  const play = useRef<HTMLButtonElement>(null);
  const forest = id === 'exitFlight';
  const label = playing ? copy.pause : forest ? copy.toSky : copy.toCity;

  useEffect(() => {
    if (!playing) return;
    const button = play.current!;
    const scene = button.closest('section')!;
    const next = scene.nextElementSibling as HTMLElement;
    const header = document.querySelector('header')!.offsetHeight;
    const from = window.scrollY;
    const to = from + next.getBoundingClientRect().top - header;
    const distance = to - from;
    const duration = Math.max(900, (forest ? 6800 : 8100) * distance / scene.offsetHeight);
    const start = performance.now();
    const width = window.innerWidth;
    let frame = 0;
    let previousY = from;
    const stop = () => {
      cancelAnimationFrame(frame);
      setPlaying(false);
    };
    const interrupt = (event: Event) => {
      if (event.target instanceof Node && button.contains(event.target)) {
        if (!(event instanceof KeyboardEvent) || event.key === 'Enter' || event.key === ' ') return;
      }
      stop();
    };
    const resize = () => {
      // Ignore the address bar sliding away on mobile.
      if (window.innerWidth !== width || !matchMedia('(pointer: coarse)').matches) stop();
    };
    const tick = (now: number) => {
      // Also yield to scrollbar drags, assistive technology and navigation.
      if (Math.abs(window.scrollY - previousY) > 2) return stop();
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      const eased = t * t * (3 - 2 * t);
      previousY = Math.round(from + distance * eased);
      window.scrollTo({ top: previousY, behavior: 'instant' });
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        stop();
        if (document.activeElement === button) next.focus({ preventScroll: true });
      }
    };

    const controller = new AbortController();
    const options = { passive: true, signal: controller.signal };
    for (const event of ['keydown', 'pointerdown', 'touchstart', 'hashchange', 'exhibition-route']) {
      window.addEventListener(event, interrupt, options);
    }
    window.addEventListener('wheel', stop, options);
    window.addEventListener('resize', resize, options);
    document.addEventListener('visibilitychange', stop, options);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
    };
  }, [forest, playing]);

  return (
    <div className={styles.rail}>
      <button className={styles.play} data-flight={id} aria-pressed={playing} aria-label={label}
        ref={play} onClick={() => setPlaying(!playing)}>
        <span className={styles.dial}>
          <Icon name={playing ? 'pause' : 'play'} size={19} />
          <svg aria-hidden="true" width="46" height="46" viewBox="0 0 46 46" fill="none">
            <circle cx="23" cy="23" r="21.5" stroke="currentColor" />
            <circle cx="23" cy="23" r="21.5" pathLength="100" stroke="currentColor" strokeWidth="2" />
          </svg>
        </span>
        <span className={styles.label}>{label}</span>
      </button>
    </div>
  );
}

export const Flight = forwardRef<HTMLElement, FlightProps>(function Flight({ id }, ref) {
  const { lang } = useI18n();
  const copy = exhibition[lang];
  const reduced = useReducedMotion();
  const forest = id === 'exitFlight';
  return (
    <section id={id} ref={ref} className={styles.root + ' ' + (forest ? styles.forest : styles.city)}
      aria-label={forest ? copy.toSky : copy.toCity}>
      {!reduced && <Playback id={id} />}
    </section>
  );
});
