import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '../store';

/**
 * SET-17: Global keyboard shortcuts for power users.
 * Only active when shortcuts are enabled in user preferences.
 *
 * Shortcuts (press key — not in an input field):
 *   G then H  → Dashboard (Home)
 *   G then T  → My Todos
 *   G then A  → Analytics
 *   G then R  → History
 *   G then S  → Settings
 *   /         → Global Search
 *   N         → New Todo (navigates to /todos with form open)
 *   Escape    → Close modals / go back
 */
export function useKeyboardShortcuts() {
  const navigate = useNavigate();
  const isLoggedIn = useAppSelector((s) => !!s.auth.accessToken);
  const user = useAppSelector((s) => s.auth.user);
  const shortcutsEnabled = user?.preferences?.keyboardShortcuts !== false; // default on

  useEffect(() => {
    // Guard inside the effect — hook itself is always called unconditionally
    if (!isLoggedIn || !shortcutsEnabled) return;

    let gPressed = false;
    let gTimer: ReturnType<typeof setTimeout> | null = null;

    function isInput(el: Element | null) {
      if (!el) return false;
      const tag = (el as HTMLElement).tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || (el as HTMLElement).isContentEditable;
    }

    function handleKeydown(e: KeyboardEvent) {
      if (isInput(document.activeElement)) return;

      // G sequences
      if (e.key === 'g' || e.key === 'G') {
        gPressed = true;
        if (gTimer) clearTimeout(gTimer);
        gTimer = setTimeout(() => { gPressed = false; }, 1000);
        return;
      }

      if (gPressed) {
        gPressed = false;
        if (gTimer) clearTimeout(gTimer);
        switch (e.key.toLowerCase()) {
          case 'h': navigate('/'); break;
          case 't': navigate('/todos'); break;
          case 'a': navigate('/analytics'); break;
          case 'r': navigate('/history'); break;
          case 's': navigate('/settings'); break;
          case 'w': navigate('/weekly-review'); break;
        }
        return;
      }

      // Single key shortcuts
      switch (e.key) {
        case '/': e.preventDefault(); navigate('/search'); break;
        case 'n': case 'N': navigate('/todos?new=1'); break;
      }
    }

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [navigate, isLoggedIn, shortcutsEnabled]);
}
