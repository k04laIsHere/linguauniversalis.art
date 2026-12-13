import { useI18n } from '../i18n/useI18n';
import { exhibition } from '../i18n/exhibition';

export function Chapter({ number, title }: { number: 'I' | 'II' | 'III'; title: string }) {
  const { lang } = useI18n();
  return <div className="chapter-label">{exhibition[lang].chapter} {number} <i /> {title}</div>;
}
