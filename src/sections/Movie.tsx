import { useState } from 'react';
import { useViewMode } from '../contexts/ViewModeContext';
import { useI18n } from '../i18n/useI18n';
import { exhibition } from '../i18n/exhibition';
import { Icon } from '../components/Marks';
import styles from './Movie.module.css';

const playLabels = { ru: 'Смотреть фильм', en: 'Watch the film', es: 'Ver la película' };
const videoId = 'bugdiiVDZCc';

export function Movie() {
  const { t, lang } = useI18n();
  const { mode } = useViewMode();
  // Keep the player and its position intact if the exhibition language changes.
  const [playerLanguage, setPlayerLanguage] = useState<typeof lang | null>(null);
  const title = 'Lingua Universalis. ' + t.cave.subtitle;
  return (
    <section id="movie" className={styles.root + (mode === 'immersive' ? ' ' + styles.cinema : '')}
      aria-labelledby="movie-title">
      <div className={styles.inner}>
        <div className={styles.heading}>
          <h2 id="movie-title">{exhibition[lang].film}</h2>
          <p>{title}</p>
        </div>
        <div className={styles.screen}>
          {playerLanguage ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&cc_load_policy=1&cc_lang_pref=${playerLanguage === 'ru' ? 'ru' : 'en'}&hl=${playerLanguage}`}
              allow="autoplay; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              title={title}
            />
          ) : (
            <button type="button" className={styles.poster} onClick={() => setPlayerLanguage(lang)}
              aria-label={playLabels[lang] + ' · ' + title}>
              <img src="/assets/images/backgrounds/movie-poster.jpg" alt="" loading="lazy" decoding="async" />
              <span><Icon name="play" size={30} /></span>
            </button>
          )}
        </div>
        <div className={styles.actions}>
          <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noopener noreferrer">
            {playLabels[lang]} · YouTube <Icon name="diagonal" size={16} />
          </a>
          {playerLanguage && <button onClick={() => setPlayerLanguage(null)}>
            {t.gallery.lightboxClose} <Icon name="close" size={16} />
          </button>}
        </div>
      </div>
    </section>
  );
}
