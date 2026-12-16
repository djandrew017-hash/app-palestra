import { useEffect } from 'react';

/** Tiene lo schermo acceso finché `enabled` (Screen Wake Lock API, dove supportata). */
export function useWakeLock(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || !('wakeLock' in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;
    const request = async () => {
      try {
        sentinel = await navigator.wakeLock.request('screen');
      } catch {
        /* negato (batteria scarica, scheda non visibile...) */
      }
    };
    // il lock viene rilasciato quando la pagina va in background: lo richiediamo al ritorno
    const onVisible = () => {
      if (!cancelled && document.visibilityState === 'visible') void request();
    };
    void request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      void sentinel?.release().catch(() => undefined);
    };
  }, [enabled]);
}
