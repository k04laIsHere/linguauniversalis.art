import { TurningPrint } from '../components/TurningPrint';
import { useRef, useState } from 'react';
import { useI18n } from '../i18n/useI18n';
import { exhibition } from '../i18n/exhibition';
import { workInfo, folio } from '../content/exhibition';
import type { GalleryWork } from '../content/galleryManifest';
import { useSwipe } from '../hooks/useSwipe';
import { Picture } from '../components/Picture';
import { Icon } from '../components/Marks';
import { openArtwork } from '../utils/panels';
import styles from './ExhibitionWall.module.css';

export function ExhibitionWall({ works }: { works: GalleryWork[] }) {
  const { lang } = useI18n();
  const copy = exhibition[lang];
  const [index, select] = useState(0);
  const direction = useRef(1);
  const step = (delta: number) => {
    direction.current = Math.sign(delta);
    select(i => (i + delta + works.length) % works.length);
  };
  const swipe = useSwipe(() => step(-1), () => step(1));
  const [current, show] = useState(works[0]);
  const requested = works[index];
  const source = useRef<HTMLButtonElement>(null);
  const open = () => openArtwork(current.id, source.current!, 'artist');
  const { title, medium, story } = workInfo(current, lang);
  return (
    <div className={styles.wall} onKeyDown={event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        step(event.key === 'ArrowRight' ? 1 : -1);
      }
    }}>
      <div className={styles.hanging}>
        <button className={styles.page} onClick={() => step(-1)} aria-label={copy.prevWork}>
          <Icon name="down" angle={90} size={27} />
        </button>
        <button ref={source} className={styles.print} data-work={current.id} onClick={open} {...swipe}>
          <TurningPrint direction={direction.current} src={requested.src} alt={workInfo(requested, lang).title}
            onPresented={() => show(requested)} sizes="(min-width: 1700px) 910px, 54vw" />
        </button>
        <button className={styles.page} onClick={() => step(1)} aria-label={copy.nextWork}>
          <Icon name="down" angle={-90} size={27} />
        </button>
      </div>
      <div className={styles.label}>
        <button onClick={open} aria-live="polite">
          <strong>{title}</strong>
          <span>{[medium, current.year, current.size].filter(Boolean).join(' · ')}</span>
          {story && <small>{copy.story}</small>}
        </button>
        <div className={styles.choices}>
          {works.map((work, i) => (
            <button key={work.id} aria-pressed={i === index} onClick={() => step(i - index)}
              aria-label={folio(i + 1) + ' · ' + workInfo(work, lang).title}>
              <Picture src={work.src} sizes="65px" alt="" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
