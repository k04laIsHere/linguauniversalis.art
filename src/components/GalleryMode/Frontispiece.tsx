import { useRef, useState, type KeyboardEvent } from 'react';
import { useViewMode } from '../../contexts/ViewModeContext';
import { featured, workInfo } from '../../content/exhibition';
import { useI18n } from '../../i18n/useI18n';
import { exhibition } from '../../i18n/exhibition';
import { scrollToId } from '../../utils/scroll';
import { openArtwork } from '../../utils/panels';
import { useSwipe } from '../../hooks/useSwipe';
import { TurningPrint } from '../TurningPrint';
import { Icon } from '../Marks';
import styles from './Frontispiece.module.css';

export function Frontispiece() {
  const { t, lang } = useI18n();
  const copy = exhibition[lang];
  const { toggleMode } = useViewMode();
  const [index, setIndex] = useState(0);
  const direction = useRef(1);
  const [current, show] = useState(featured[0]);
  const requested = featured[index];
  const { artist, title } = workInfo(current, lang);
  const step = (delta: number) => {
    direction.current = delta;
    setIndex(i => (i + delta + featured.length) % featured.length);
  };
  const swipe = useSwipe(() => step(-1), () => step(1));
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  };
  const source = useRef<HTMLButtonElement>(null);
  const open = () => openArtwork(current.id, source.current!, 'featured');
  return (
    <section className={styles.cover} aria-label={copy.featured} onKeyDown={onKeyDown}>
      <div className={styles.intro}>
        <div className={styles.subtitle}>{t.cave.subtitle}</div>
        <h1 className={styles.title}>Lingua <br />Universalis</h1>
        <p>{copy.intro}</p>
        <div className={styles.actions}>
          <button className={styles.enter} onClick={toggleMode}>
            <Icon name="portal" size={22} />{copy.enter}
          </button>
          <button className={styles.works} onClick={() => scrollToId('works')}>
            {copy.viewWorks} <Icon name="arrow" angle={90} size={18} />
          </button>
        </div>
      </div>
      <figure className={styles.plate}>
        <button ref={source} data-cover className={styles.image} {...swipe} aria-label={copy.open + ' · ' + title} onClick={open}>
          <TurningPrint src={requested.src} alt={workInfo(requested, lang).title} direction={direction.current} eager
            onPresented={() => show(requested)}
            sizes="(max-width:760px) 92vw, (min-width:1800px) 820px, 46vw" />
        </button>
        <figcaption className={styles.caption}>
          <button onClick={open} aria-live="polite">
            <span className={styles.workTitle}>{title}</span>
            <span className={styles.credit}>{artist} <i /> {current.year}</span>
          </button>
          <div className={styles.arrows}>
            <button aria-label={copy.prevWork} onClick={() => step(-1)}>
              <Icon name="down" angle={90} size={23} />
            </button>
            <button aria-label={copy.nextWork} onClick={() => step(1)}>
              <Icon name="down" angle={-90} size={23} />
            </button>
          </div>
        </figcaption>
      </figure>
    </section>
  );
}
