export type NotificationType = 'morning_briefing' | 'evening_checkin' | 'overdue_alert';
export type NotificationStatus = 'pending' | 'delivered' | 'failed';
export type NotificationChannel = 'push_mobile' | 'push_web' | 'email';

export interface Notification {
  id: string;
  user_id: string;
  todo_id?: string;
  type: NotificationType;
  channel: NotificationChannel;
  scheduled_time: string;
  delivered_at?: string;
  status: NotificationStatus;
}

export interface PushToken {
  id: string;
  user_id: string;
  token: string;
  platform: 'ios' | 'android' | 'web';
  created_at: string;
}
