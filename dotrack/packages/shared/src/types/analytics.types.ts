import type { DailyStatus } from './checkin.types';

export interface WeeklySummary {
  todo_id: string;
  week_start: string;
  week_end: string;
  total_points: number;
  max_points: number;
  completion_pct: number;
  days_submitted: number;
  days_skipped: number;
  days_missed: number;
}

export interface MonthlySummary {
  todo_id: string;
  month: string; // YYYY-MM
  total_points: number;
  max_points: number;
  completion_pct: number;
}

export interface MoodDataPoint {
  date: string;
  mood: DailyStatus;
  points: number;
}

export interface ActualVsExpected {
  date: string;
  expected_result: string;
  actual_progress: number;
  progress_points: number;
}

export interface CompletionTrend {
  date: string;
  completion_pct: number;
}

export interface StreakRecord {
  id: string;
  todo_id: string;
  current_streak: number;
  longest_streak: number;
  last_checkin_date?: string;
}

export interface OverallAnalytics {
  total_todos: number;
  completed_todos: number;
  abandoned_todos: number;
  avg_completion_pct: number;
  total_points_earned: number;
  best_day: string;
  worst_day: string;
}
