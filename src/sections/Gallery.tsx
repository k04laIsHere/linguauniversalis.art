import { ArtistPicker } from '../components/ArtistPicker';
import { useI18n } from '../i18n/useI18n';
import { exhibition } from '../i18n/exhibition';
import { artistAnchor, artistInfo, artistName, artists, collections, folio, workInfo } from '../content/exhibition';
import { galleryWorks } from '../content/galleryManifest';
import { useRoute, writeHash } from '../contexts/ViewModeContext';
import { openArtwork, openArtist } from '../utils/panels';
import { Icon } from '../components/Marks';
import { ExhibitionWall } from './ExhibitionWall';
import { Picture } from '../components/Picture';
import styles from './Gallery.module.css';

/** The desktop wall and the narrow catalogue share a single artist index. */
export function Gallery() {
  const { lang } = useI18n();
  const copy = exhibition[lang];
  const { anchor, params } = useRoute();
  const id = 'works';
  const filter = params.get('artist') ?? '';
  const selected = anchor === id && artists.includes(filter) ? filter : '';
  const groups = selected ? collections.filter(group => group.name === selected) : collections;

  const filterBy = (artist: string) => {
    const query = artist ? '?' + new URLSearchParams({ artist }) : '';
    writeHash('#' + id + query, true);
  };

  return (
    <section id={id} tabIndex={-1} className={styles.root} aria-labelledby="collection-heading">
      <div className={styles.inner}>
        <div className={styles.heading}>
          <h2 id="collection-heading">
            {copy.collection}<sup>{folio(selected ? groups[0].works.length : galleryWorks.length)}</sup>
          </h2>
          <ArtistPicker value={selected} choose={filterBy} />
        </div>

        {groups.map(({ name, member, works }) => {
          const info = member && artistInfo(member, lang);
          return (
            <article className={styles.artist} key={name} id={artistAnchor(name)} data-artist={name}>
              <header>
                {member && <Picture src={member.photoSrc} alt="" sizes="(max-width:760px) 72px, 145px" className={styles.portrait} />}
                <div className={styles.identity}>
                  <h3>{artistName(name, lang)}</h3>
                  <span>{info?.country}</span>
                </div>
                <p>{info?.blurb}</p>
                {member && (
                  <button className={styles.bio} onClick={e => openArtist(member.id, e.currentTarget.closest('header')!)}>
                    <Icon name="plus" size={17} /> {copy.about}
                  </button>
                )}
              </header>
              <ExhibitionWall works={works} />
              <div className={styles.works}>
                {works.map(work => {
                  const { title, medium, story } = workInfo(work, lang);
                  return (
                    <button className={styles.work} key={work.id} data-work={work.id}
                      onClick={e => openArtwork(work.id, e.currentTarget)}>
                      <span className={styles.mat}>
                        <Picture src={work.src} alt="" sizes="(max-width: 760px) 43vw, (max-width: 1650px) 21vw, 394px" />
                        <span className={styles.enlarge}><Icon name="expand" /></span>
                      </span>
                      <span className={styles.title}>{title}</span>
                      <span className={styles.meta}>{[medium, work.year, work.size].filter(Boolean).join(' · ')}</span>
                      {story && <span className={styles.story}>{copy.story}</span>}
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
