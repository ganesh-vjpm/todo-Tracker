import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { persistStore, persistReducer, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch, useSelector } from 'react-redux';
import type { User, Todo, DailyCheckIn } from '@dotrack/shared';

// ─── Auth slice ──────────────────────────────────────────────────────────────

interface AuthState { user: User | null; accessToken: string | null; refreshToken: string | null; }

const authSlice = createSlice({
  name: 'auth',
  initialState: { user: null, accessToken: null, refreshToken: null } as AuthState,
  reducers: {
    setCredentials(state, action: PayloadAction<{ user: User; accessToken: string; refreshToken: string }>) {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
    },
    clearCredentials(state) { state.user = null; state.accessToken = null; state.refreshToken = null; },
  },
});

// ─── Todos slice ─────────────────────────────────────────────────────────────

interface TodosState { items: Todo[]; loading: boolean; }

const todosSlice = createSlice({
  name: 'todos',
  initialState: { items: [], loading: false } as TodosState,
  reducers: {
    setTodos(state, action: PayloadAction<Todo[]>) { state.items = action.payload; },
    addTodo(state, action: PayloadAction<Todo>) { state.items.unshift(action.payload); },
    updateTodo(state, action: PayloadAction<Todo>) {
      const idx = state.items.findIndex((t) => t.id === action.payload.id);
      if (idx !== -1) state.items[idx] = action.payload;
    },
    removeTodo(state, action: PayloadAction<string>) { state.items = state.items.filter((t) => t.id !== action.payload); },
    setLoading(state, action: PayloadAction<boolean>) { state.loading = action.payload; },
  },
});

// ─── CheckIn slice ───────────────────────────────────────────────────────────

interface CheckInState { byTodoId: Record<string, DailyCheckIn[]>; loading: boolean; }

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

// ─── UI slice ────────────────────────────────────────────────────────────────

const uiSlice = createSlice({
  name: 'ui',
  initialState: { theme: 'light' as 'light' | 'dark', syncStatus: 'idle' as 'idle' | 'syncing' | 'error' },
  reducers: {
    setTheme(state, action: PayloadAction<'light' | 'dark'>) { state.theme = action.payload; },
    setSyncStatus(state, action: PayloadAction<'idle' | 'syncing' | 'error'>) { state.syncStatus = action.payload; },
  },
});

// ─── Store ───────────────────────────────────────────────────────────────────

const authPersistConfig = { key: 'auth', storage: AsyncStorage };
const persistedAuth = persistReducer(authPersistConfig, authSlice.reducer);

export const store = configureStore({
  reducer: {
    auth: persistedAuth,
    todos: todosSlice.reducer,
    checkIn: checkInSlice.reducer,
    ui: uiSlice.reducer,
  },
  middleware: (getDefault) =>
    getDefault({ serializableCheck: { ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER] } }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppSelector = <T>(sel: (s: RootState) => T) => useSelector(sel);
export const useAppDispatch = () => useDispatch<AppDispatch>();

// Named exports for actions
export const { setCredentials, clearCredentials } = authSlice.actions;
export const { setTodos, addTodo, updateTodo, removeTodo } = todosSlice.actions;
export const { setCheckIns, addCheckIn } = checkInSlice.actions;
export const { setTheme, setSyncStatus } = uiSlice.actions;
