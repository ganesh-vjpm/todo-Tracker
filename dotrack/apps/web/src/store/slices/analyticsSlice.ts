import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface AnalyticsState {
  overall: Record<string, unknown> | null;
  byTodoId: Record<string, unknown>;
}

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState: { overall: null, byTodoId: {} } as AnalyticsState,
  reducers: {
    setOverall(state, action: PayloadAction<Record<string, unknown>>) { state.overall = action.payload; },
    setTodoAnalytics(state, action: PayloadAction<{ todoId: string; data: unknown }>) {
      state.byTodoId[action.payload.todoId] = action.payload.data;
    },
  },
});

export const { setOverall, setTodoAnalytics } = analyticsSlice.actions;
export default analyticsSlice.reducer;
