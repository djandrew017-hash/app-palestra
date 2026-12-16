import { useEffect, useRef } from 'react';

/**
 * Salva `value` dopo `delayMs` di inattività, e subito quando il componente viene smontato
 * o la pagina va in background (nessuna modifica persa).
 */
export function useDebouncedSave<T>(value: T | undefined, save: (v: T) => Promise<void> | void, delayMs = 400): void {
  const latest = useRef(value);
  const dirty = useRef(false);
  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    // il primo valore caricato non è una modifica
    if (latest.current === undefined || latest.current === value) {
      latest.current = value;
      return;
    }
    latest.current = value;
    dirty.current = true;
    const id = window.setTimeout(() => {
      if (dirty.current && latest.current !== undefined) {
        dirty.current = false;
        void saveRef.current(latest.current);
      }
    }, delayMs);
    return () => window.clearTimeout(id);
  }, [value, delayMs]);

  useEffect(() => {
    const flush = () => {
      if (dirty.current && latest.current !== undefined) {
        dirty.current = false;
        void saveRef.current(latest.current);
      }
    };
    const onHide = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      flush();
    };
  }, []);
}
