import { HOUR_MS } from '../domain/matching';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Formats an event timestamp as a concise English relative duration (e.g. "14h ago", "2d ago").
 * All time comparisons operate on numeric timestamps; formatting happens solely at display time.
 */
export function formatRelativeTime(timestamp: number, now: number): string {
  const diffMs = Math.max(0, now - timestamp);
  if (diffMs < MINUTE_MS) return 'Just now';
  if (diffMs < HOUR_MS) {
    return `${Math.floor(diffMs / MINUTE_MS)}m ago`;
  }
  if (diffMs < 48 * HOUR_MS) {
    return `${Math.floor(diffMs / HOUR_MS)}h ago`;
  }
  return `${Math.floor(diffMs / DAY_MS)}d ago`;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

/** Format a Unix timestamp (ms) into an HTML datetime-local input value (YYYY-MM-DDTHH:mm). */
export function toDateTimeLocalValue(timestamp: number): string {
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Format a Unix timestamp (ms) into a concise human-readable English date & time. */
export function formatDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

/** Format remaining lockout milliseconds as MM:SS (ceiling to next whole second). */
export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

/** Parse an HTML datetime-local value into a Unix timestamp (ms), or null when invalid/empty. */
export function fromDateTimeLocalValue(value: string): number | null {
  if (value.trim().length === 0) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}
