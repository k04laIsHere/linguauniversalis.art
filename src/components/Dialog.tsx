import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Marks';
import { useI18n } from '../i18n/useI18n';

interface Props {
  children: ReactNode;
  title: string;
  close: () => void;
  className?: string;
}

/** Native top layer gives all panels the same focus trap, Escape and focus return. */
export function Dialog({ children, title, close, className }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const dismiss = useRef(close);
  dismiss.current = close;
  const { t } = useI18n();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    closeButton.current?.focus({ preventScroll: true });
    // Repeated native Escape requests can be non-cancelable in Chromium.
    // Keep the topmost dialog measurable until its own exit has finished.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || dialog.querySelector('dialog[open]')) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) dismiss.current();
    };
    dialog.addEventListener('keydown', escape);
    return () => {
      dialog.removeEventListener('keydown', escape);
      dialog.close();
    };
  }, []);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.querySelector('.dialog-inner')?.scrollTo(0, 0);
    if (!dialog.contains(document.activeElement)) closeButton.current?.focus({ preventScroll: true });
  }, [title]);
  return (
    <dialog
      ref={ref}
      className={'exhibition-dialog ' + (className ?? '')}
      aria-label={title}
      onCancel={e => { e.preventDefault(); close(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
    >
      <div className="dialog-inner">
        <button ref={closeButton} className="dialog-close" aria-label={t.gallery.lightboxClose} onClick={close}>
          <Icon name="close" size={22} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
