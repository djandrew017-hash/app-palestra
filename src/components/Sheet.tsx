import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export interface SheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** Altezza piena (es. selettore esercizi) */
  tall?: boolean;
}

/** Pannello modale dal basso, comodo da usare con il pollice. */
export function Sheet({ open, title, onClose, children, footer, tall }: SheetProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`pb-safe relative flex w-full max-w-xl flex-col rounded-t-3xl bg-surface outline-none ${tall ? 'h-[92dvh]' : 'max-h-[92dvh]'}`}
      >
        <div className="flex items-center justify-between gap-2 px-4 pt-3">
          <h2 id={titleId} className="truncate text-xl font-bold">
            {title}
          </h2>
          <button
            aria-label="Chiudi"
            onClick={onClose}
            className="grid h-12 w-12 place-items-center rounded-xl active:bg-surface-2"
          >
            <X size={24} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{children}</div>
        {footer && <div className="border-t border-line/60 p-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
