import { useState, useEffect, useRef, type ReactNode } from 'react';
import Sidebar from './Sidebar';
import { useAppSelector } from '../../store';

export default function AppLayout({ children }: { children: ReactNode }) {
  const [online, setOnline] = useState(navigator.onLine);
  const [syncBanner, setSyncBanner] = useState<'syncing' | 'error' | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const accessToken = useAppSelector((s) => s.auth.accessToken);

  // ERR-04: online/offline tracking
  useEffect(() => {
    const handleOnline = () => { setOnline(true); setSyncBanner('syncing'); setTimeout(() => setSyncBanner(null), 2000); };
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // PROG-06: WebSocket listener for real-time updates
  useEffect(() => {
    if (!accessToken) return;

    const wsUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:4000')
      .replace(/^http/, 'ws')
      .replace('/api/v1', '') + '/ws?token=' + accessToken;

    function connect() {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => console.log('[WS] Connected');
      ws.onclose = () => {
        // Reconnect after 5s if still logged in
        setTimeout(() => { if (accessToken) connect(); }, 5000);
      };
      ws.onerror = () => ws.close();
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          // Dispatch a custom DOM event that pages can listen to
          window.dispatchEvent(new CustomEvent('dotrack:ws', { detail: msg }));
        } catch { /* ignore parse errors */ }
      };
    }

    connect();
    return () => { wsRef.current?.close(); };
  }, [accessToken]);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f5f6fa' }}>
      <Sidebar />

      <main style={{
        marginLeft: 220, flex: 1, minHeight: '100vh',
        minWidth: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column',
      }}>
        {/* ERR-04: sync / offline banner */}
        {!online && (
          <div style={s.offlineBanner}>
            📡 You're offline — read-only mode. Changes will sync when you reconnect.
          </div>
        )}
        {online && syncBanner === 'syncing' && (
          <div style={{ ...s.offlineBanner, background: '#ecfdf5', borderColor: '#6ee7b7', color: '#065f46' }}>
            ✅ Back online — syncing your changes…
          </div>
        )}
        {online && syncBanner === 'error' && (
          <div style={s.offlineBanner}>
            ⚠ Sync failed — <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4f46e5', fontWeight: 600, fontSize: 13 }} onClick={() => window.location.reload()}>Retry</button>
          </div>
        )}

        <div style={s.content}>{children}</div>
      </main>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  offlineBanner: {
    background: '#fef3c7', borderBottom: '1px solid #fde68a',
    padding: '10px 32px', fontSize: 13, color: '#92400e', flexShrink: 0,
  },
  content: { flex: 1, width: '100%', padding: '32px', boxSizing: 'border-box' },
};
