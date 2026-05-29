import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { DailyCheckIn } from '@dotrack/shared';

interface CheckInState {
  byTodoId: Record<string, DailyCheckIn[]>;
  loading: boolean;
}

const checkInSlice = createSlice({
  name: 'checkIn',
  initialState: { byTodoId: {}, loading: false } as CheckInState,
  reducers: {
    setCheckIns(state, action: PayloadAction<{ todoId: string; items: DailyCheckIn[] }>) {
      state.byTodoId[action.payload.todoId] = action.payload.items;
    },
    addCheckIn(state, action: PayloadAction<DailyCheckIn>) {
      const list = state.byTodoId[action.payload.todo_id] ?? [];
      state.byTodoId[action.payload.todo_id] = [...list, action.payload];
    },
    setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload; },
  },
});

export const { setCheckIns, addCheckIn, setLoading } = checkInSlice.actions;
export default checkInSlice.reducer;
