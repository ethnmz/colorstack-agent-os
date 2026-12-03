// Dates are shown in the club's time zone so server and browser render the same text.
const TZ = "America/Chicago";

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso));
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatLongDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso));
}

export function hoursSince(iso: string, now = Date.now()): number {
  return (now - new Date(iso).getTime()) / 3_600_000;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const h = hoursSince(iso, now);
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m ago`;
  if (h < 24) return `${Math.round(h)}h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d}d ago`;
}

/** Whole days from today (club time) to a YYYY-MM-DD date. Negative means overdue. */
export function daysUntil(isoDate: string, now = Date.now()): number {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(now));
  const a = Date.parse(`${today}T00:00:00Z`);
  const b = Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function dueLabel(isoDate: string): { text: string; tone: "bad" | "warn" | "muted" } {
  const d = daysUntil(isoDate);
  if (d < 0) return { text: d === -1 ? "Due yesterday" : `${-d} days overdue`, tone: "bad" };
  if (d === 0) return { text: "Due today", tone: "warn" };
  if (d === 1) return { text: "Due tomorrow", tone: "warn" };
  return { text: `Due ${formatDay(isoDate)}`, tone: "muted" };
}
