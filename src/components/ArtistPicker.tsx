import { useState } from 'react';
import { artistName, artists, memberByName } from '../content/exhibition';
import { useI18n } from '../i18n/useI18n';
import { exhibition } from '../i18n/exhibition';
import { Dialog } from './Dialog';
import { Icon, Seal } from './Marks';
import { Picture } from './Picture';
import styles from './ArtistPicker.module.css';

export function ArtistPicker({ value, choose }: { value: string; choose: (name: string) => void }) {
  const [open, toggle] = useState(false);
  const { lang, t } = useI18n();
  const title = exhibition[lang].artists;
  const label = (name: string) => name ? artistName(name, lang) : t.gallery.artistFilterAll;
  return <>
    <button type="button" className={styles.trigger} data-picker aria-haspopup="dialog" aria-expanded={open}
      onClick={() => toggle(true)}>
      {label(value)} <Icon name="down" size={17} />
    </button>
    {open && <Dialog title={title} close={() => toggle(false)} className={styles.picker}>
      <h3>{title}</h3>
      <div className={styles.list} onKeyDown={e => {
        if (!['ArrowDown','ArrowUp','Home','End'].includes(e.key)) return;
        e.preventDefault();
        const items = Array.from(e.currentTarget.querySelectorAll('button'));
        const index = items.indexOf(document.activeElement as HTMLButtonElement);
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 :
          (index + items.length + (e.key === 'ArrowUp' ? -1 : 1)) % items.length;
        items[next].focus();
      }}>
        {['', ...artists].map(name => {
          const member = memberByName.get(name);
          return <button key={name} aria-pressed={value === name} onClick={() => {
            toggle(false);
            choose(name);
          }}>
            {member ? <Picture src={member.photoSrc} alt="" sizes="44px" loading="eager" /> : <Seal size={36} />}
            {label(name)}
            {value === name && <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 10l5 5 9-10" fill="none" stroke="currentColor" strokeWidth="1.7"/>
            </svg>}
          </button>;
        })}
      </div>
    </Dialog>}
  </>;
}
