import { useLayoutEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../animation/gsap';
import { useI18n } from '../i18n/useI18n';
import { exhibition } from '../i18n/exhibition';
import { galleryWorks } from '../content/galleryManifest';
import { folio, workInfo } from '../content/exhibition';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useViewportFlashlight } from '../hooks/useViewportFlashlight';
import { openArtwork, openPanel } from '../utils/panels';
import { scrollToId } from '../utils/scroll';
import { Chapter } from '../components/Chapter';
import { Icon, Seed } from '../components/Marks';
import { Picture } from '../components/Picture';
import styles from './Cave.module.css';

// Visual rhymes, not claims of historical influence. Keep the order of
// ancient sites in sync with the trilingual cave captions.
const pairs = [
  'andreyvaganov-theunityoftheuniverse',
  'joslenorsini-the-amazon-1',
  'omargodines-serenada-i',
  'joslenorsini-language',
];

function Dialogue({ index }: { index: number }) {
  const { t, lang } = useI18n();
  const copy = exhibition[lang];
  const site = t.cave.artifacts[index];
  const work = galleryWorks.find(w => w.id === pairs[index])!;
  const { title, artist } = workInfo(work, lang);
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const id = 'dialogue-' + index;
  const toggle = () => {
    setExpanded(!expanded);
    if (!expanded) {
      // Keep the original mark and the reverse control within reach.
      const mark = trigger.current!.closest('article')!;
      const top = mark.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * .22) {
        mark.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' });
      }
    }
  };

  return (
    <article className={styles.mark} data-mark data-expanded={expanded}
      onKeyDown={event => {
        if (expanded && event.key === 'Escape') {
          setExpanded(false);
          trigger.current?.focus({ preventScroll: true });
        }
      }}>
      <button ref={trigger} className={styles.artifact} onClick={toggle}
        aria-expanded={expanded} aria-controls={id}>
        <Picture src={`/assets/art/art-${index + 1}.webp`} sizes="(max-width: 760px) 90vw, 43vw" alt="" />
        <span>{site.title} <i /> {site.location}</span>
        <span className={styles.compare}>
          {expanded ? copy.dialogue : copy.compare} <Icon name="plus" size={17} />
        </span>
      </button>
      <div className={styles.response}>
        <div id={id} className={styles.reveal} aria-hidden={!expanded}
          onTransitionEnd={event => {
            if (event.propertyName === 'grid-template-rows' && event.currentTarget === event.target) ScrollTrigger.refresh();
          }}>
          <div>
            <button className={styles.modern} disabled={!expanded}
              onClick={e => openArtwork(work.id, e.currentTarget)}
              title={copy.open}>
              <Picture src={work.src} sizes="(max-width: 760px) 82vw, 40vw" alt="" />
              <span>{title} <Icon name="plus" size={17} /></span>
              <small>{artist} · {work.year}</small>
            </button>
          </div>
        </div>
        <div className={styles.verse}>
          <span className={styles.number}>{folio(index + 1)} <i /> {folio(t.cave.artifacts.length)}</span>
          <p>{t.cave.manifesto[index + 1]}</p>
        </div>
      </div>
    </article>
  );
}

export function Cave() {
  const { t, lang } = useI18n();
  const copy = exhibition[lang];
  const root = useRef<HTMLElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const tilt = useViewportFlashlight(root, shade, !reduced);

  useLayoutEffect(() => {
    if (reduced) return;
    const ctx = gsap.context(() => {
      gsap.to('.' + styles.hands, {
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: '.' + styles.front, start: 'top top', end: 'bottom 22%', scrub: true },
      });
      gsap.utils.toArray<HTMLElement>('[data-mark]').forEach(plate => {
        gsap.fromTo(plate, { yPercent: 6, opacity: .68 }, {
          yPercent: 0, opacity: 1, ease: 'power1.out',
          scrollTrigger: { trigger: plate, start: 'top 98%', end: 'top 40%', scrub: true },
        });
      });
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section id="cave" ref={root} className={styles.root}>
      <div className={styles.wall} aria-hidden="true">
        <div className={styles.hands} />
        <div ref={shade} className={styles.shade} />
        <div className={styles.edge} />
      </div>
      <div className={styles.front}>
        <div className={styles.titleBlock}>
          <Chapter number="I" title={t.header.cave} />
          <h1>{copy.first}</h1>
        </div>
        <div className={styles.footer}>
          {tilt.supported ? (
            <button className={styles.tilt} onClick={tilt.toggle} aria-pressed={tilt.sensor === 'on'} aria-live="polite">
              <Seed size={26} /> {tilt.sensor === 'on' ? copy.tiltOff : tilt.sensor === 'off' ? copy.tilt : copy[tilt.sensor]}
            </button>
          ) : <span className={styles.aim}>
            <Seed size={28} /> <span>{copy.light}</span><span>{copy.touchLight}</span>
          </span>}
          <button onClick={() => scrollToId('manifesto')} aria-label={t.header.manifesto}>
            <Icon name="down" size={24} />
          </button>
          <span>{t.cave.artifacts[0].title} · {t.cave.artifacts[0].location}</span>
        </div>
      </div>

      <div className={styles.manifesto} id="manifesto">
        <Seed size={74} />
        <h2>{t.cave.manifestoTitle}</h2>
        <p>{t.cave.manifesto[0]}</p>
      </div>

      <div id="ancient" className={styles.ancient}>
        {t.cave.artifacts.map((_, index) => <Dialogue key={index} index={index} />)}
        <button className={styles.declaration} aria-haspopup="dialog" onClick={() => openPanel('declaration')}>
          <svg aria-hidden="true" viewBox="0 0 40 32" width="40" height="32" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 27C16 23 9 21 2 22Q3 13 2 5C9 4 16 6 20 10Q21 19 20 27ZM20 27C25 23 31 21 38 22Q37 13 38 5C31 4 25 6 20 10"/>
            <path d="M20 10Q23 4 32 2M20 10Q17 4 8 2"/>
          </svg>
          <span>{t.declaration.title}</span>
        </button>
      </div>
      <div className={styles.outro}>
        <button onClick={() => scrollToId('exitFlight')}>{copy.travel}<Icon name="arrow" angle={90} /></button>
      </div>
    </section>
  );
}
