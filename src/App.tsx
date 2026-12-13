import { immersionComponent } from './loadImmersion';
import { Suspense } from 'react';
import { I18nProvider } from './i18n/I18nProvider';
import { useI18n } from './i18n/useI18n';
import { exhibition } from './i18n/exhibition';
import { ViewModeProvider, useViewMode } from './contexts/ViewModeContext';
import { GalleryMode } from './components/GalleryMode/GalleryMode';
import { Loader } from './components/Loader/Loader';
import { GalleryLightbox } from './components/GalleryLightbox/GalleryLightbox';
import { ErrorBoundary } from './utils/errorBoundary';

function AppContent() {
  const Immersion = immersionComponent();
  const { mode, setMode } = useViewMode();
  const { lang } = useI18n();
  const copy = exhibition[lang];

  return (
    <div className={`appRoot mode-${mode}`}>
      {mode === 'gallery' ? (
        <GalleryMode />
      ) : (
        <ErrorBoundary fallback={
          <div className="mode-status">
            <p>{copy.error}</p>
            <button onClick={() => location.reload()}>{copy.retry}</button>
            <button onClick={() => setMode('gallery')}>{copy.return}</button>
          </div>
        }>
          <Suspense fallback={<Loader />}>
            <Immersion />
          </Suspense>
        </ErrorBoundary>
      )}
      <GalleryLightbox />
    </div>
  );
}

export function App() {
  return (
    <I18nProvider>
      <ViewModeProvider>
        <AppContent />
      </ViewModeProvider>
    </I18nProvider>
  );
}
