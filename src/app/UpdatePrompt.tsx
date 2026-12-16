import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/Button';

/** Avvisa quando l'app è pronta offline o quando c'è una nuova versione. */
export function UpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  // il messaggio "pronta offline" si chiude da solo
  useEffect(() => {
    if (!offlineReady) return;
    const id = window.setTimeout(() => setOfflineReady(false), 4000);
    return () => window.clearTimeout(id);
  }, [offlineReady, setOfflineReady]);

  if (!offlineReady && !needRefresh) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 top-[calc(1rem+env(safe-area-inset-top))] z-50 mx-auto max-w-xl rounded-2xl border border-line bg-surface p-4 shadow-xl"
    >
      <p className="font-semibold">{needRefresh ? 'Nuova versione disponibile' : "App pronta per l'uso offline"}</p>
      <div className="mt-3 flex gap-2">
        {needRefresh && <Button onClick={() => void updateServiceWorker(true)}>Aggiorna</Button>}
        <Button
          variant="secondary"
          onClick={() => {
            setOfflineReady(false);
            setNeedRefresh(false);
          }}
        >
          Chiudi
        </Button>
      </div>
    </div>
  );
}
