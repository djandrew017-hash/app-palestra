import { DEFAULT_SETTINGS } from '@/domain/constants';
import type { Settings } from '@/domain/types';
import type { SettingsRepository } from '../repositories';
import type { PalestraDB } from '../schema';
import { now } from './common';

/** Unisce le impostazioni salvate con i default (nuovi campi aggiunti in futuro). */
export function withDefaults(s: Partial<Settings> | undefined): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    progression: { ...DEFAULT_SETTINGS.progression, ...s?.progression },
    id: 'settings',
  };
}

export function createSettingsRepository(db: PalestraDB): SettingsRepository {
  return {
    async get() {
      return withDefaults(await db.settings.get('settings'));
    },
    async update(patch) {
      await db.transaction('rw', db.settings, async () => {
        const cur = withDefaults(await db.settings.get('settings'));
        await db.settings.put({ ...cur, ...patch, id: 'settings', updatedAt: now() });
      });
    },
  };
}
