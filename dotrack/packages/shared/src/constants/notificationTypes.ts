import type { NotificationType } from '../types/notification.types';

export const NOTIFICATION_DEFAULTS: Record<NotificationType, { time: string; label: string }> = {
  morning_briefing: {
    time: '06:00',
    label: 'Morning Briefing',
  },
  evening_checkin: {
    time: '21:00',
    label: 'Evening Check-in Reminder',
  },
  overdue_alert: {
    time: '', // triggered on event, not scheduled time
    label: 'Overdue Alert',
  },
};

// Grace period — check-in for previous day accepted until this time
export const CHECKIN_GRACE_PERIOD_HOUR = 6; // 6 AM next day (CHECK-10)

// Maximum concurrent sessions per user
export const MAX_SESSIONS = 5; // AUTH-10

// Guest mode todo limit
export const GUEST_TODO_LIMIT = 3; // AUTH-04
