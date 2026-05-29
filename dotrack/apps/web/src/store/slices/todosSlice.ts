import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Todo } from '@dotrack/shared';

interface TodosState {
  items: Todo[];
  loading: boolean;
  error: string | null;
}

const todosSlice = createSlice({
  name: 'todos',
  initialState: { items: [], loading: false, error: null } as TodosState,
  reducers: {
    setTodos(state, action: PayloadAction<Todo[]>) { state.items = action.payload; },
    addTodo(state, action: PayloadAction<Todo>) { state.items.unshift(action.payload); },
    updateTodo(state, action: PayloadAction<Todo>) {
      const idx = state.items.findIndex(t => t.id === action.payload.id);
      if (idx !== -1) state.items[idx] = action.payload;
    },
    removeTodo(state, action: PayloadAction<string>) {
      state.items = state.items.filter(t => t.id !== action.payload);
    },
    setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload; },
    setError(state, action: PayloadAction<string | null>) { state.error = action.payload; },
  },
});

export const { setTodos, addTodo, updateTodo, removeTodo, setLoading, setError } = todosSlice.actions;
export default todosSlice.reducer;
