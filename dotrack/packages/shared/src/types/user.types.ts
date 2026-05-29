export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  timezone: string;
  preferences: UserPreferences;
  created_at: string;
}

export interface UserPreferences {
  defaultProgressView: 'percentage' | 'pie';
  weekStartDay: 'monday' | 'sunday';
  theme: 'light' | 'dark';
  notifications: NotificationPreferences;
}

export interface NotificationPreferences {
  morningEnabled: boolean;
  morningTime: string; // HH:mm
  eveningEnabled: boolean;
  eveningTime: string; // HH:mm
  overdueEnabled: boolean;
  emailEnabled: boolean;
  pushEnabled: boolean;
}

export interface GuestSession {
  sessionId: string;
  createdAt: string;
  todosCount: number;
}
