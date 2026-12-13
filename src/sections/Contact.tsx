import { contactData } from '../content/contactData';
import { featured, workInfo } from '../content/exhibition';
import { useViewMode } from '../contexts/ViewModeContext';
import { useI18n } from '../i18n/useI18n';
import { exhibition } from '../i18n/exhibition';
import { Icon, Seal, Seed } from '../components/Marks';
import { Picture } from '../components/Picture';
import { openArtwork } from '../utils/panels';
import { scrollToId } from '../utils/scroll';
import styles from './Contact.module.css';

const labels = {
  ru: { top: 'Наверх', title: 'Продолжим разговор', invitation: 'Какая работа вам запомнилась? Напишите нам.' },
  en: { top: 'Back to top', title: 'Continue the conversation', invitation: 'Which work stayed with you? Write to us.' },
  es: { top: 'Volver arriba', title: 'Sigamos conversando', invitation: '¿Qué obra se te quedó grabada? Escríbenos.' },
};

export function Contact() {
  const { lang } = useI18n();
  const { mode, toggleMode } = useViewMode();
  const dark = mode === 'immersive';
  const copy = exhibition[lang];
  const work = featured[0];
  const text = labels[lang];
  return (
    <section id="contact" className={styles.root + (dark ? ' ' + styles.dark : '')} aria-labelledby="contact-title">
      <div className={styles.inner}>
        <div className={styles.body}>
          <button className={styles.seal} aria-label={copy.open + ' · ' + workInfo(work, lang).title}
            onClick={event => openArtwork(work.id, event.currentTarget)}>
            {dark ? <Seed size={420} /> : <Seal size={420} />}
            <Picture src={work.src} sizes="(max-width: 760px) 115px, 210px" alt="" />
          </button>
          <div>
            <span className={styles.label}>{copy.contact}</span>
            <h2 id="contact-title">{text.title}</h2>
            <p>{text.invitation}</p>
            <a href={'mailto:' + contactData.email}>
              {contactData.email} <Icon name="diagonal" />
            </a>
          </div>
        </div>
        <footer>
          <span>Lingua Universalis</span>
          <button onClick={toggleMode}>{dark ? copy.return : copy.enter} <Icon name={dark ? 'grid' : 'portal'} size={18} /></button>
          <button onClick={() => scrollToId(dark ? 'immersive' : 'archive')}>
            {text.top} <Icon name="arrow" angle={-90} size={18} />
          </button>
        </footer>
      </div>
    </section>
  );
}
