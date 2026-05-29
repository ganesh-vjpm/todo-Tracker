export interface DayPlan {
  id: string;
  todo_id: string;
  day_number: number;
  date: string; // ISO date YYYY-MM-DD
  daily_todo: string;
  description?: string;
  expected_result: string;
  created_at: string;
  updated_at: string;
}

export interface CreateDayPlanDto {
  todo_id: string;
  day_number: number;
  date: string;
  daily_todo: string;
  description?: string;
  expected_result: string;
}

export interface UpdateDayPlanDto {
  daily_todo?: string;
  description?: string;
  expected_result?: string;
}
