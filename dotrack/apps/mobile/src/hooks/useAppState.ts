import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

/**
 * Fires a callback when the app transitions from background to foreground.
 * Used to trigger background sync on resume.
 */
export function useAppState(onForeground: () => void) {
  const appState = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (appState.current.match(/inactive|background/) && next === 'active') {
        onForeground();
      }
      appState.current = next;
    });
    return () => sub.remove();
  }, [onForeground]);
}
