import { events } from '../../content/eventsData';
import { EventRecord } from '../EventRecord';
import { useI18n } from '../../i18n/useI18n';
import { openPanel } from '../../utils/panels';
import { useSectionNavigation } from '../../utils/scroll';
import { Contact } from '../../sections/Contact';
import { Movie } from '../../sections/Movie';
import { Gallery } from '../../sections/Gallery';
import { Header } from '../Header/Header';
import { Icon } from '../Marks';
import { Frontispiece } from './Frontispiece';
import styles from './GalleryMode.module.css';

const voices = {
  ru: ['Ладонь на камне.', 'Ответ на холсте.', 'Между ними тысячи лет. И один язык, который мы понимаем без перевода.'],
  en: ['A hand on stone.', 'An answer on canvas.', 'Thousands of years apart, we still understand each other through art.'],
  es: ['Una mano en la roca.', 'Una respuesta en el lienzo.', 'Nos separan miles de años. El arte nos permite entendernos sin traducción.'],
};

function Manifesto() {
  const { t, lang } = useI18n();
  const [first, answer, closer] = voices[lang];
  return (
    <section id="manifesto" className={styles.manifesto}>
      <div className={styles.page}>
        <h2 className={styles.label}>{t.cave.manifestoTitle}</h2>
        <p className={styles.lede}>{first}<span>{answer}</span></p>
        <p className={styles.closer}>{closer}</p>
        <button onClick={() => openPanel('declaration')} className={styles.declaration}>
          <Icon name="plus" size={18} /> {t.declaration.title}
        </button>
      </div>
    </section>
  );
}

export function GalleryMode() {
  const { t } = useI18n();
  useSectionNavigation('gallery');
  return (
    <>
      <Header />
      <main className={styles.root}>
        <Frontispiece />
        <Manifesto />
        <Gallery />
        <section id="events" className={styles.events}>
          <h2>{t.header.events}</h2>
          {events.map(e => <EventRecord key={e.id} item={e} />)}
        </section>
        <Movie />
        <Contact />
      </main>
    </>
  );
}
