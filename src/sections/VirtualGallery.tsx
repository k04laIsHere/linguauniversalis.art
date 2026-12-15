import { ArtistPicker } from '../components/ArtistPicker';
import { useLayoutEffect, useRef } from 'react';
import { artistAnchor, artistInfo, artists, collections, workInfo } from '../content/exhibition';
import { useI18n } from '../i18n/useI18n';
import { exhibition } from '../i18n/exhibition';
import { useRoute, writeHash } from '../contexts/ViewModeContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { openArtwork, openArtist } from '../utils/panels';
import { Chapter } from '../components/Chapter';
import { Icon } from '../components/Marks';
import { Picture } from '../components/Picture';
import styles from './VirtualGallery.module.css';

function Room({ group }: { group: typeof collections[number] }) {
  const { name, member, works } = group;
  const { lang } = useI18n();
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const info = member && artistInfo(member, lang);
  const copy = exhibition[lang];
  const selection = works.slice(0, 4);

  useLayoutEffect(() => {
    const room = root.current!;
    if (reduced) return;
    let frame = 0, x = 0, y = 0, goalX = 0, goalY = 0;
    const draw = () => {
      frame = 0;
      const box = room.getBoundingClientRect();
      const travel = Math.max(-1, Math.min(1, (box.top * 2 + box.height - innerHeight) / (innerHeight + box.height)));
      x += (goalX - x) * .14;
      y += (goalY - y) * .14;
      room.style.setProperty('--eye', x.toFixed(2) + 'px');
      room.style.setProperty('--depth', (travel * Math.min(68, innerWidth * .055) + y).toFixed(2) + 'px');
      if (Math.abs(goalX - x) + Math.abs(goalY - y) > .15) frame = requestAnimationFrame(draw);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const follow = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      goalX = (e.clientX / innerWidth - .5) * 32;
      goalY = (e.clientY / innerHeight - .5) * 26;
      schedule();
    };
    const reset = () => { goalX = goalY = 0; schedule(); };
    // The dialog takes over the pointer. Settle the room under it now so
    // closing doesn't trigger a second glide back to the neutral position.
    const settle = () => { x = y = 0; reset(); };
    const stop = () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      room.removeEventListener('pointermove', follow);
      room.removeEventListener('pointerleave', reset);
      room.removeEventListener('click', settle);
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return stop();
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
      room.addEventListener('pointermove', follow);
      room.addEventListener('pointerleave', reset);
      room.addEventListener('click', settle);
      reset();
    });
    observer.observe(room);
    return () => {
      observer.disconnect();
      stop();
      room.style.removeProperty('--eye');
      room.style.removeProperty('--depth');
    };
  }, [reduced]);

  return (
    <article className={styles.room} ref={root} data-artist={name} id={artistAnchor(name)}>
      {member && info && <header className={styles.author}>
        <button onClick={e => openArtist(member.id, e.currentTarget)}>
          <span className={styles.face}>
            <Picture src={member.photoSrc} alt="" sizes="(max-width:760px) 90px, 175px" />
          </span>
          <span className={styles.name}>{info.name}</span>
          <small>{info.country}</small>
          <span className={styles.bio}>
            <Icon name="plus" size={15} />
            {works.length > selection.length ? `${copy.allWorks} · ${works.length}` : copy.about}
          </span>
        </button>
      </header>}
      {selection.map(work => {
        const { title } = workInfo(work, lang);
        return (
          <button className={styles.work} data-work={work.id} key={work.id}
            onPointerMove={e => { if (e.pointerType !== 'touch' && !('hover' in e.currentTarget.dataset)) e.currentTarget.dataset.hover = ''; }}
            onPointerLeave={e => { delete e.currentTarget.dataset.hover; }}
            onPointerCancel={e => { delete e.currentTarget.dataset.hover; }}
            onClick={e => {
              openArtwork(work.id, e.currentTarget, 'artist');
              delete e.currentTarget.dataset.hover;
            }}>
            <span className={styles.art}>
              <Picture src={work.src} alt="" sizes="(max-width:760px) 43vw, (min-width:1850px) 530px, 29vw" />
            </span>
            <span className={styles.title}>{title}</span>
          </button>
        );
      })}
    </article>
  );
}

export function VirtualGallery() {
  const { lang } = useI18n();
  const copy = exhibition[lang];
  const { anchor, params } = useRoute();
  const filter = params.get('artist') || '';
  const active = anchor === 'gallery' && artists.includes(filter) ? filter : '';
  return (
    <section className={styles.root} id="gallery" tabIndex={-1} aria-labelledby="collection-heading">
      <div className={styles.heading}>
        <Chapter number="III" title={copy.city} />
        <h2 id="collection-heading">{copy.collection}</h2>
        <ArtistPicker value={active} choose={artist => {
          writeHash('#gallery' + (artist ? '?' + new URLSearchParams({ artist }) : ''), true);
        }} />
      </div>
      {collections.filter(group => !active || group.name === active).map(group => <Room key={group.name} group={group} />)}
    </section>
  );
}
