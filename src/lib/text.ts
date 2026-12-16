/** Normalizza per la ricerca: minuscolo, senza accenti, spazi compattati. */
export function normalizeSearch(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
