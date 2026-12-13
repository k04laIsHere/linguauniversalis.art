import { useI18n } from '../../i18n/useI18n';
import { exhibition } from '../../i18n/exhibition';
import { Seal } from '../Marks';
import styles from './Loader.module.css';

// Only shown while the Immersion code loads. No artificial delays or scroll locks.
export function Loader() {
  const { lang } = useI18n();
  return (
    <div role="status" className={styles.root}>
      <Seal size={68} />
      <span>{exhibition[lang].loading}</span>
    </div>
  );
}
