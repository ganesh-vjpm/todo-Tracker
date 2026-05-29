import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface UiState {
  theme: 'light' | 'dark';
  defaultProgressView: 'percentage' | 'pie';
  syncStatus: 'idle' | 'syncing' | 'error';
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: { theme: 'light', defaultProgressView: 'percentage', syncStatus: 'idle' } as UiState,
  reducers: {
    setTheme(state, action: PayloadAction<'light' | 'dark'>) { state.theme = action.payload; },
    setProgressView(state, action: PayloadAction<'percentage' | 'pie'>) { state.defaultProgressView = action.payload; },
    setSyncStatus(state, action: PayloadAction<'idle' | 'syncing' | 'error'>) { state.syncStatus = action.payload; },
  },
});

export const { setTheme, setProgressView, setSyncStatus } = uiSlice.actions;
export default uiSlice.reducer;
