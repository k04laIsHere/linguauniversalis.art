import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../animation/gsap';
import { teamMembers, type TeamMember } from '../content/teamData';
import { artistInfo } from '../content/exhibition';
import { useI18n } from '../i18n/useI18n';
import { exhibition } from '../i18n/exhibition';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTilt } from '../hooks/useTilt';
import { openArtist } from '../utils/panels';
import { Chapter } from '../components/Chapter';
import { Icon } from '../components/Marks';
import { Picture } from '../components/Picture';
import styles from './Team.module.css';

function Portrait({ member }: { member: TeamMember }) {
  const { lang } = useI18n();
  const { name, country } = artistInfo(member, lang);
  const tilt = useTilt(10);
  return (
    <button className={styles.portrait} {...tilt} onClick={e => openArtist(member.id, e.currentTarget)}
      aria-label={exhibition[lang].about + ' · ' + name + ' ' + country}>
      <span className={styles.print}>
        <Picture src={member.photoSrc} alt="" sizes="(max-width: 760px) 42vw, (max-width: 1640px) 20vw, 350px" />
      </span>
      <span className={styles.name}>{name} <Icon name="plus" size={17} /></span>
      <span className={styles.country}>{country}</span>
    </button>
  );
}

export function Team() {
  const { lang } = useI18n();
  const copy = exhibition[lang];
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    if (reduced) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.' + styles.portrait).forEach((portrait, i) => {
        // Measure the fixed grid position, then let the portraits rise out of the clouds.
        gsap.fromTo(portrait, { yPercent: i % 2 ? 14 : 8, opacity: .32 }, {
          yPercent: 0, opacity: 1, ease: 'power2.out',
          scrollTrigger: { trigger: portrait, start: 'top 100%', end: 'top 55%', scrub: true },
        });
      });
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section id="team" tabIndex={-1} className={styles.root} aria-labelledby="artists-heading" ref={root}>
      <Chapter number="II" title={copy.artists} />
      <h2 id="artists-heading">{copy.sky}</h2>
      <div className={styles.grid}>
        {teamMembers.map(member => <Portrait key={member.id} member={member} />)}
      </div>
    </section>
  );
}
