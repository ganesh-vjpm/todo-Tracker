export type DailyStatus = 'great' | 'good' | 'nice' | 'bad' | 'worse';

export type CheckInState = 'submitted' | 'skipped' | 'missed' | 'pending';

export interface DailyCheckIn {
  id: string;
  todo_id: string;
  date: string; // ISO date YYYY-MM-DD
  actual_progress: number; // 0–100
  progress_points: number; // 0–10
  daily_status: DailyStatus;
  daily_note?: string;
  state: CheckInState;
  submitted_at?: string;
}

export interface CreateCheckInDto {
  todo_id: string;
  date: string;
  actual_progress: number;
  progress_points: number;
  daily_status: DailyStatus;
  daily_note?: string;
}

export interface SubTodoCheckInUpdate {
  sub_todo_id: string;
  progress: number;
  status: 'not_started' | 'in_progress' | 'done';
}
