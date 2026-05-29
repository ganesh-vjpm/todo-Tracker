import { CHECKIN_GRACE_PERIOD_HOUR } from '../constants/notificationTypes';

/**
 * STK-02, STK-04
 * Determines if a check-in submitted at `submittedAt` counts for `targetDate`.
 * Supports grace period: submission before 6 AM next day counts for previous day.
 */
export function isCheckInValidForDate(
  targetDate: string,  // YYYY-MM-DD
  submittedAt: Date,
  timezone: string
): boolean {
  const targetDay = new Date(`${targetDate}T00:00:00`);
  const nextDayGrace = new Date(targetDay);
  nextDayGrace.setDate(nextDayGrace.getDate() + 1);
  nextDayGrace.setHours(CHECKIN_GRACE_PERIOD_HOUR, 0, 0, 0);

  const dayStart = targetDay;
  return submittedAt >= dayStart && submittedAt < nextDayGrace;
}

/**
 * STK-03
 * Returns whether a streak is broken given the last check-in date and today's date.
 */
export function isStreakBroken(lastCheckInDate: string, today: string): boolean {
  const last = new Date(lastCheckInDate);
  const current = new Date(today);
  const diffMs = current.getTime() - last.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return diffDays > 1;
}

/**
 * STK-07
 * Distinguishes between skipped (user-marked) and missed (system-detected).
 */
export function classifyAbsence(
  wasUserMarkedSkipped: boolean
): 'skipped' | 'missed' {
  return wasUserMarkedSkipped ? 'skipped' : 'missed';
}
