import { useState } from 'react';
import { Database, Trash2 } from 'lucide-react';
import { Button } from '@/components/Button';
import { Card, SectionTitle } from '@/components/Card';
import { NumberStepper } from '@/components/NumberStepper';
import { Page } from '@/components/Page';
import { Segmented } from '@/components/Segmented';
import { useHasDemoData, useRepos, useSettings } from '@/db/hooks';
import { formatDuration } from '@/lib/format';
import { formatWeight } from '@/lib/units';

export function SettingsPage() {
  const repos = useRepos();
  const s = useSettings();
  const hasDemo = useHasDemoData();
  const [busy, setBusy] = useState(false);
  const u = (patch: Parameters<typeof repos.settings.update>[0]) => void repos.settings.update(patch);
  // in lb i passi restano in kg interni; la visualizzazione converte
  const w = (kg: number) => formatWeight(kg, s.unit);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title="Profilo">
      <SectionTitle>Allenamento</SectionTitle>
      <Card className="space-y-4">
        <Segmented
          label="Unità"
          value={s.unit}
          options={[
            { value: 'kg', label: 'kg' },
            { value: 'lb', label: 'lb' },
          ]}
          onChange={(unit) => u({ unit })}
        />
        <NumberStepper
          label="Recupero"
          value={s.defaultRestSec}
          step={15}
          min={15}
          max={600}
          format={formatDuration}
          onChange={(defaultRestSec) => u({ defaultRestSec })}
        />
        <NumberStepper
          label="Bilanciere"
          value={s.barWeightKg}
          step={2.5}
          min={0}
          max={50}
          format={w}
          onChange={(barWeightKg) => u({ barWeightKg })}
        />
      </Card>

      <SectionTitle>Progressione</SectionTitle>
      <Card className="space-y-4">
        <Segmented
          label="Suggerimenti"
          value={s.progression.enabled ? 'on' : 'off'}
          options={[
            { value: 'on', label: 'Sì' },
            { value: 'off', label: 'No' },
          ]}
          onChange={(v) => u({ progression: { ...s.progression, enabled: v === 'on' } })}
        />
        <NumberStepper
          label="Incremento"
          value={s.progression.incrementKg}
          step={0.5}
          min={0.5}
          max={10}
          format={w}
          onChange={(incrementKg) => u({ progression: { ...s.progression, incrementKg } })}
        />
        <NumberStepper
          label="Incremento manubri"
          value={s.progression.incrementKgDumbbell}
          step={0.5}
          min={0.5}
          max={10}
          format={w}
          onChange={(incrementKgDumbbell) => u({ progression: { ...s.progression, incrementKgDumbbell } })}
        />
        <p className="text-sm text-muted">
          Propone l'aumento quando nella sessione precedente hai chiuso tutte le serie al massimo del range.
        </p>
      </Card>

      <SectionTitle>Dati di esempio</SectionTitle>
      <Card className="space-y-3">
        <p className="text-muted">
          Tre schede (Push, Pull, Gambe), un programma a rotazione e circa 8 settimane di allenamenti finti, per provare
          storico e statistiche.
        </p>
        {hasDemo ? (
          <Button
            variant="danger"
            block
            disabled={busy}
            icon={<Trash2 size={20} />}
            onClick={() => void run(() => repos.demo.clear())}
          >
            Rimuovi dati di esempio
          </Button>
        ) : (
          <Button
            variant="secondary"
            block
            disabled={busy}
            icon={<Database size={20} />}
            onClick={() => void run(() => repos.demo.load())}
          >
            {busy ? 'Caricamento…' : 'Carica dati di esempio'}
          </Button>
        )}
      </Card>

      <SectionTitle>Privacy</SectionTitle>
      <Card className="text-muted">
        Tutti i dati restano su questo dispositivo. Backup ed esportazione arrivano nella fase 6.
      </Card>
      <p className="mt-6 text-center text-xs text-muted">Versione {__APP_VERSION__}</p>
    </Page>
  );
}
