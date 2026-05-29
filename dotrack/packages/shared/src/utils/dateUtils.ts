/**
 * Returns today's date string in YYYY-MM-DD format for a given IANA timezone.
 */
export function getTodayInTimezone(timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date());
}

/**
 * Converts a UTC ISO string to a YYYY-MM-DD date string in the given timezone.
 */
export function toLocalDateString(isoString: string, timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(
    new Date(isoString)
  );
}

/**
 * Returns the scheduled notification Date object for a given time string (HH:mm)
 * on today's date in the user's timezone.
 */
export function getScheduledTime(timeStr: string, timezone: string): Date {
  const today = getTodayInTimezone(timezone);
  return new Date(`${today}T${timeStr}:00`);
}

/**
 * Checks if a given date string (YYYY-MM-DD) is before today in the given timezone.
 */
export function isOverdue(dueDateStr: string, timezone: string): boolean {
  const today = getTodayInTimezone(timezone);
  return dueDateStr < today;
}

/**
 * Returns ISO week number for a given date.
 */
export function getISOWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}
