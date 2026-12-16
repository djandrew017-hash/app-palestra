import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { Database, Download, FileSpreadsheet, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/Button';
import { Card, SectionTitle } from '@/components/Card';
import { ConfirmButton } from '@/components/ConfirmButton';
import { Chip, Toggle } from '@/components/Field';
import { NumberStepper } from '@/components/NumberStepper';
import { Page } from '@/components/Page';
import { Segmented } from '@/components/Segmented';
import { Sheet } from '@/components/Sheet';
import { useHasDemoData, useRepos, useSettings } from '@/db/hooks';
import type { ImportReport } from '@/db/repositories';
import { saveFile } from '@/lib/download';
import { formatAgo, formatDuration } from '@/lib/format';
import { formatWeight } from '@/lib/units';

const ALL_PLATES = [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5];

export function SettingsPage() {
  const repos = useRepos();
  const s = useSettings();
  const hasDemo = useHasDemoData();
  const lastBackup = useLiveQuery(() => repos.backup.lastBackupAt(), [repos]);
  const [busy, setBusy] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const u = (patch: Parameters<typeof repos.settings.update>[0]) => void repos.settings.update(patch);
  const w = (kg: number) => formatWeight(kg, s.unit);
  const today = format(Date.now(), 'yyyy-MM-dd');

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };

  const doImport = (mode: 'replace' | 'merge') =>
    run(async () => {
      if (!importFile) return;
      const r: ImportReport = await repos.backup.importJson(importFile, mode);
      setImportFile(null);
      setMessage({
        ok: true,
        text: `Backup importato: ${r.counts.sessions ?? 0} sessioni, ${r.counts.sets ?? 0} serie.`,
      });
    });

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
        <Segmented
          label="La settimana inizia"
          value={String(s.weekStartsOn) as '0' | '1'}
          options={[
            { value: '1', label: 'Lun' },
            { value: '0', label: 'Dom' },
          ]}
          onChange={(v) => u({ weekStartsOn: v === '1' ? 1 : 0 })}
        />
      </Card>

      <SectionTitle>Timer e schermo</SectionTitle>
      <Card className="space-y-2">
        <Toggle label="Suono a fine recupero" checked={s.timerSound} onChange={(timerSound) => u({ timerSound })} />
        <Toggle
          label="Vibrazione a fine recupero"
          hint="Non disponibile su iPhone"
          checked={s.timerVibration}
          onChange={(timerVibration) => u({ timerVibration })}
        />
        <Toggle
          label="Schermo sempre acceso in sessione"
          checked={s.keepScreenOn}
          onChange={(keepScreenOn) => u({ keepScreenOn })}
        />
      </Card>

      <SectionTitle>Bilanciere e dischi</SectionTitle>
      <Card className="space-y-4">
        <NumberStepper
          label="Bilanciere"
          value={s.barWeightKg}
          step={2.5}
          min={0}
          max={50}
          format={w}
          onChange={(barWeightKg) => u({ barWeightKg })}
        />
        <div>
          <p className="mb-2 font-medium">Dischi disponibili</p>
          <div className="flex flex-wrap gap-2">
            {ALL_PLATES.map((p) => {
              const on = s.availablePlatesKg.includes(p);
              return (
                <Chip
                  key={p}
                  active={on}
                  onClick={() =>
                    u({
                      availablePlatesKg: on
                        ? s.availablePlatesKg.filter((x) => x !== p)
                        : [...s.availablePlatesKg, p].sort((a, b) => b - a),
                    })
                  }
                >
                  {w(p)}
                </Chip>
              );
            })}
          </div>
        </div>
      </Card>

      <SectionTitle>Progressione</SectionTitle>
      <Card className="space-y-4">
        <Toggle
          label="Suggerimenti di progressione"
          hint="Quando nella sessione precedente hai chiuso tutte le serie al massimo del range"
          checked={s.progression.enabled}
          onChange={(enabled) => u({ progression: { ...s.progression, enabled } })}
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
      </Card>

      <SectionTitle>Backup e dati</SectionTitle>
      <Card className="space-y-3">
        <p className="flex items-start gap-2 text-muted">
          <ShieldCheck size={20} className="mt-0.5 shrink-0 text-accent" />
          Tutti i dati restano su questo dispositivo: nessun dato viene inviato altrove. Fai un backup ogni tanto per
          non perderli.
        </p>
        <p className="text-sm text-muted">Ultimo backup: {lastBackup ? formatAgo(lastBackup) : 'mai'}</p>
        <Button
          block
          disabled={busy}
          icon={<Download size={20} />}
          onClick={() =>
            void run(async () => saveFile(await repos.backup.exportJson(), `palestra-backup-${today}.json`))
          }
        >
          Esporta backup completo
        </Button>
        <Button
          variant="secondary"
          block
          disabled={busy}
          icon={<Upload size={20} />}
          onClick={() => fileInput.current?.click()}
        >
          Importa backup
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            setImportFile(e.target.files?.[0] ?? null);
            e.target.value = '';
          }}
        />
        <Button
          variant="secondary"
          block
          disabled={busy}
          icon={<FileSpreadsheet size={20} />}
          onClick={() =>
            void run(async () => saveFile(await repos.backup.exportCsv(), `palestra-storico-${today}.csv`))
          }
        >
          Esporta storico in CSV
        </Button>
        {message && (
          <p className={`rounded-xl p-3 ${message.ok ? 'bg-accent/15 text-accent' : 'bg-danger/15 text-danger'}`}>
            {message.text}
          </p>
        )}
      </Card>

      <SectionTitle>Dati di esempio</SectionTitle>
      <Card className="space-y-3">
        <p className="text-muted">
          Tre schede, un programma Push / Pull / Legs e circa 8 settimane di allenamenti finti, per provare l'app.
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

      <SectionTitle>Zona pericolosa</SectionTitle>
      <Card>
        <ConfirmButton
          variant="danger"
          block
          disabled={busy}
          confirmLabel="Tocca di nuovo: cancella tutto"
          onConfirm={() =>
            void run(async () => {
              await repos.backup.resetAll();
              setMessage({ ok: true, text: 'Tutti i dati sono stati cancellati.' });
            })
          }
        >
          Cancella tutti i dati
        </ConfirmButton>
      </Card>

      <p className="mt-6 text-center text-xs text-muted">Palestra · versione {__APP_VERSION__}</p>

      <Sheet open={!!importFile} title="Importa backup" onClose={() => setImportFile(null)}>
        <div className="space-y-3 pt-2">
          <p className="text-muted">{importFile?.name}</p>
          <Button block size="lg" disabled={busy} onClick={() => void doImport('merge')}>
            Unisci ai dati attuali
          </Button>
          <p className="text-sm text-muted">
            Aggiunge ciò che manca; per i record presenti in entrambi tiene la versione più recente.
          </p>
          <ConfirmButton
            variant="danger"
            block
            disabled={busy}
            confirmLabel="Tocca di nuovo: i dati attuali verranno sostituiti"
            onConfirm={() => void doImport('replace')}
          >
            Sostituisci tutti i dati
          </ConfirmButton>
        </div>
      </Sheet>
    </Page>
  );
}
