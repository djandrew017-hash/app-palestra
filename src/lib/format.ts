import { format, formatDistanceToNowStrict, isToday, isYesterday } from 'date-fns';
import { it } from 'date-fns/locale';

/** 3725 → "1:02:05", 125 → "2:05" */
export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  return h > 0 ? `${h}:${mm}:${String(sec).padStart(2, '0')}` : `${mm}:${String(sec).padStart(2, '0')}`;
}

/** Durata leggibile: 4500 → "1 h 15 min" */
export function formatDurationLong(totalSec: number): string {
  const m = Math.round(totalSec / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

export function formatDay(ts: number): string {
  if (isToday(ts)) return 'Oggi';
  if (isYesterday(ts)) return 'Ieri';
  return format(ts, 'EEEE d MMMM', { locale: it });
}

export function formatDate(ts: number, pattern = 'd MMM yyyy'): string {
  return format(ts, pattern, { locale: it });
}

export function formatAgo(ts: number): string {
  return formatDistanceToNowStrict(ts, { locale: it, addSuffix: true });
}
