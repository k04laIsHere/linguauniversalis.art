import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useI18n } from '../../i18n/useI18n';
import { exhibition } from '../../i18n/exhibition';
import { artistAnchor, artistName, artists } from '../../content/exhibition';
import { sectionHash, useViewMode } from '../../contexts/ViewModeContext';
import { scrollToId } from '../../utils/scroll';
import { openPanel } from '../../utils/panels';
import { useActiveSection } from './useActiveSection';
import { Dialog } from '../Dialog';
import { Icon, Seal, Seed } from '../Marks';
import styles from './Header.module.css';

const galleryLinks = ['manifesto', 'works', 'events', 'movie', 'contact'];
const journeyLinks = ['manifesto', 'ancient', 'team', 'events', 'gallery', 'movie', 'contact'];
const languages = { ru: 'Русский', en: 'English', es: 'Español' } as const;
type Popup = 'language' | 'artists' | 'menu' | null;

export function Header() {
  const { lang, setLang, t } = useI18n();
  const { mode, setMode } = useViewMode();
  const copy = exhibition[lang];
  const dark = mode === 'immersive';
  const items = dark ? journeyLinks : galleryLinks;
  const active = useActiveSection(items);
  const [popup, setPopup] = useState<Popup>(null);
  const language = useRef<HTMLButtonElement>(null);
  const artistButton = useRef<HTMLButtonElement>(null);
  const labels: Record<string, string> = {
    manifesto: t.header.manifesto, works: copy.artists, events: t.header.events,
    movie: copy.film, contact: copy.contact, ancient: t.header.ancient,
    team: copy.artists, gallery: copy.collection,
  };

  useEffect(() => {
    if (!popup || popup === 'menu') return;
    const trigger = popup === 'language' ? language.current : artistButton.current;
    const outside = (e: Event) => {
      if (!trigger?.parentElement?.contains(e.target as Node)) setPopup(null);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPopup(null);
        trigger?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [popup]);

  const jump = (e: MouseEvent, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setPopup(null);
    scrollToId(id);
  };

  const link = (id: string, label: string) => (
    <a key={id} href={sectionHash(id, mode)} onClick={e => jump(e, id)}
      aria-current={active === id ? 'location' : undefined}>{label}</a>
  );
  const artistLinks = () => artists.map(name => link(artistAnchor(name), artistName(name, lang)));
  const switcher = (
    <div className={styles.switcher}>
      {(['gallery', 'immersive'] as const).map(value => (
        <button
          key={value}
          className={styles.mode}
          aria-pressed={mode === value}
          onClick={() => {
            setPopup(null);
            if (mode === value) scrollToId(dark ? 'immersive' : 'archive');
            else setMode(value);
          }}
        >
          <Icon name={value === 'gallery' ? 'grid' : 'portal'} size={16} />
          {value === 'gallery' ? copy.gallery : copy.immersion}
        </button>
      ))}
    </div>
  );

  return (
    <header className={`${styles.header} ${dark ? styles.dark : ''}`}>
      <div className={styles.bar}>
        <a className={styles.brand} href={dark ? '#immersive' : '#archive'}
          onClick={e => jump(e, dark ? 'immersive' : 'archive')} aria-label="Lingua Universalis">
          {dark ? <Seed /> : <Seal size={43} />}
          <span>Lingua<br />Universalis</span>
        </a>

        <nav className={styles.links} aria-label={copy.menu}>
          {items.map(id => id !== 'works' ? link(id, labels[id]) : (
            <div className={styles.dropdown} key={id}>
              <button ref={artistButton} className={styles.artists} aria-expanded={popup === 'artists'}
                aria-current={active === id ? 'location' : undefined}
                onClick={() => setPopup(popup === 'artists' ? null : 'artists')}>
                {copy.artists}<Icon name="down" size={13} />
              </button>
              {popup === 'artists' && (
                <div className={styles.popover}>
                  {link('works', copy.allWorks)}
                  {artistLinks()}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className={styles.controls}>
          <div className={styles.dropdown}>
            <button className={styles.language} ref={language}
              aria-expanded={popup === 'language'} aria-label={copy.language + ' · ' + lang.toUpperCase()}
              onClick={() => setPopup(popup === 'language' ? null : 'language')}>
              {lang.toUpperCase()} <Icon name="down" size={13} />
            </button>
            {popup === 'language' && (
              <div className={`${styles.popover} ${styles.languageList}`}>
                {(Object.keys(languages) as Array<keyof typeof languages>).map(code => (
                  <button key={code} lang={code} aria-pressed={lang === code} onClick={() => {
                    setLang(code);
                    setPopup(null);
                    language.current?.focus();
                  }}>{languages[code]}</button>
                ))}
              </div>
            )}
          </div>
          {switcher}
          <button className={styles.menu} aria-expanded={popup === 'menu'} aria-label={copy.menu} onClick={() => setPopup('menu')}>
            {dark ? <svg width="29" height="25" viewBox="0 0 29 25" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
              <path d="M2 9C12 0 17 14 27 5M2 19C12 10 17 24 27 15" />
            </svg> : <Icon name="menu" size={25} />}
          </button>
        </div>
      </div>
      {popup === 'menu' && (
        <Dialog title={copy.menu} close={() => setPopup(null)} className={styles.sheet}>
          <nav className={styles.mobileLinks} aria-label={copy.menu}>
            {switcher}
            {items.map(id => (
              <div key={id}>
                {link(id, labels[id])}
                {id === 'manifesto' && !dark && (
                  <button onClick={() => { setPopup(null); openPanel('declaration'); }}>{t.declaration.title}</button>
                )}
                {id === 'works' && <div className={styles.submenu}>{artistLinks()}</div>}
              </div>
            ))}
          </nav>
        </Dialog>
      )}
    </header>
  );
}
