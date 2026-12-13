import { useEffect, useState, useRef } from 'react';
import { type EventItem } from '../content/eventsData';
import { folio } from '../content/exhibition';
import { useI18n } from '../i18n/useI18n';
import { exhibition } from '../i18n/exhibition';
import { useSwipe } from '../hooks/useSwipe';
import { Icon } from './Marks';
import { Dialog } from './Dialog';
import { TurningPrint } from './TurningPrint';
import { Picture } from './Picture';
import styles from './EventRecord.module.css';

function PhotoViewer({ index, item, close }: { index: number; item: EventItem; close: () => void }) {
  const { lang } = useI18n();
  const copy = exhibition[lang];
  const [photo, setPhoto] = useState(index);
  const title = lang === 'ru' ? item.titleRu : lang === 'es' ? item.titleEs : item.titleEn;
  const count = item.images.length;
  const direction = useRef(1);
  const step = (delta: number) => {
    direction.current = delta;
    setPhoto(n => (n + delta + count) % count);
  };
  const swipe = useSwipe(() => step(-1), () => step(1));

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        step(event.key === 'ArrowRight' ? 1 : -1);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [count]);

  return (
    <Dialog title={title} close={close} className={styles.photoDialog}>
      <div className={styles.screen} {...swipe}>
        <div className={styles.photo}><TurningPrint full src={item.images[photo]} alt={title} direction={direction.current} /></div>
        <div className={styles.controls}>
          <button aria-label={copy.back} onClick={() => step(-1)}><Icon name="arrow" angle={180} /></button>
          <span aria-live="polite">{folio(photo + 1)} / {folio(count)}</span>
          <button aria-label={copy.next} onClick={() => step(1)}><Icon name="arrow" /></button>
        </div>
      </div>
    </Dialog>
  );
}

export function EventRecord({ item, inset = false }: { item: EventItem; inset?: boolean }) {
  const { lang } = useI18n();
  const copy = exhibition[lang];
  const [photo, setPhoto] = useState<number | null>(null);
  const suffix = lang === 'ru' ? 'Ru' : lang === 'es' ? 'Es' : 'En';
  const title = item[`title${suffix}`];
  const fullWidth = '(max-width: 800px) 91vw, 50vw';
  return (
    <article id={item.id} className={styles.event + (inset ? ' ' + styles.inset : '')}>
      <div className={styles.record}>
        <span className={styles.date}>{item[`date${suffix}`]}</span>
        <h3>{title}</h3>
        <p className={styles.venue}>{item[`location${suffix}`]}</p>
        <p>{item[`fullStory${suffix}`]}</p>
        {item.links && (
          <nav aria-label={copy.sources + ' · ' + title}>
            {item.links.map(link => (
              <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">
                {link[`title${suffix}`]} <Icon name="diagonal" size={15} />
              </a>
            ))}
          </nav>
        )}
      </div>
      <div className={styles.photos}>
        {item.images.map((src, i) => (
          <button key={src} onClick={() => setPhoto(i)} aria-label={copy.viewPhoto + ' ' + folio(i + 1) + ' · ' + title}>
            <Picture src={src} alt="" sizes={i && item.images.length > 2 ? '(max-width: 800px) 44vw, 26vw' : fullWidth} />
          </button>
        ))}
      </div>
      {photo !== null && <PhotoViewer index={photo} item={item} close={() => setPhoto(null)} />}
    </article>
  );
}
