import type { Lang } from '../i18n/types';
import { galleryWorks, type GalleryWork } from './galleryManifest';
import { teamMembers, type TeamMember } from './teamData';

// Keep existing artist bookmarks (not all member IDs match the URL spelling).
export const artistAnchor = (name: string) => 'artist-' + name.replace(/\s+/g, '-').toLowerCase();
export const memberByName = new Map(teamMembers.map(member => [member.name, member]));
export const artists = Array.from(new Set(galleryWorks.map(work => work.artist)));
export const collections = artists.map(name => ({
  name,
  member: memberByName.get(name),
  works: galleryWorks.filter(work => work.artist === name),
}));

// One plate per artist. This is a selection, independent of catalogue order.
export const featured = [
  'andreyvaganov-theunityoftheuniverse',
  'evgenyglobenko-1',
  'joslenorsini-the-amazon-1',
  'omargodines-serenada-ii',
  'petertsvetkov-4',
  'thomasharutunyan-romeoandjuliet',
  'meritxellrodes-autumn-kolomenskoye',
].map(id => galleryWorks.find(work => work.id === id)).filter((w): w is GalleryWork => !!w);

export function artistName(name: string, lang: Lang) {
  const member = memberByName.get(name);
  if (!member) return name;
  return lang === 'ru' ? member.nameRu : lang === 'es' ? member.nameEs : member.name;
}

export function artistInfo(member: TeamMember, lang: Lang) {
  const suffix = lang === 'ru' ? 'Ru' : lang === 'es' ? 'Es' : 'En';
  return {
    name: artistName(member.name, lang),
    fullName: member[`fullName${suffix}`],
    country: member[`country${suffix}`],
    blurb: member[`blurb${suffix}`],
    bio: member[`bio${suffix}`],
    exhibitions: member[`exhibitions${suffix}`],
    vision: member[`vision${suffix}`],
  };
}

export function workInfo(work: GalleryWork, lang: Lang) {
  const suffix = lang === 'ru' ? 'Ru' : lang === 'es' ? 'Es' : 'En';
  return {
    title: work[`title${suffix}`],
    artist: artistName(work.artist, lang),
    medium: work[`medium${suffix}`] || work.mediumEn,
    story: work[`story${suffix}`],
  };
}

export const folio = (n: number) => String(n).padStart(2, '0');
