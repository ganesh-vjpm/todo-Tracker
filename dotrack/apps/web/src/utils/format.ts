/** Format a date string (YYYY-MM-DD or ISO) to a readable form like "Dec 24, 2026" */
export function fmtDate(raw: string | undefined | null): string {
  if (!raw) return '';
  // Slice to YYYY-MM-DD to avoid timezone shift
  const ymd = raw.slice(0, 10);
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
