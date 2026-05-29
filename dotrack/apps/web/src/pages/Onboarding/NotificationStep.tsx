import { useState } from 'react';

interface NotifPrefs {
  morningEnabled: boolean;
  morningTime: string;
  eveningEnabled: boolean;
  eveningTime: string;
  overdueEnabled: boolean;
}

interface Props { onNext: (prefs: NotifPrefs) => void; }

export default function NotificationStep({ onNext }: Props) {
  const [prefs, setPrefs] = useState<NotifPrefs>({
    morningEnabled: true,
    morningTime: '06:00',
    eveningEnabled: true,
    eveningTime: '21:00',
    overdueEnabled: true,
  });

  const toggle = (key: keyof NotifPrefs) =>
    setPrefs((p) => ({ ...p, [key]: !p[key] }));
  const setTime = (key: 'morningTime' | 'eveningTime') => (e: React.ChangeEvent<HTMLInputElement>) =>
    setPrefs((p) => ({ ...p, [key]: e.target.value }));

  return (
    <div style={s.wrap}>
      <div style={s.icon}>🔔</div>
      <h2 style={s.heading}>Notification preferences</h2>
      <p style={s.sub}>DoTrack nudges you at the right time. You can change these in Settings anytime.</p>

      <div style={s.rows}>
        <div style={s.row}>
          <div>
            <strong style={{ fontSize: 14 }}>Morning briefing</strong>
            <p style={s.rowSub}>Daily plan summary at your preferred time</p>
          </div>
          <div style={s.rowRight}>
            {prefs.morningEnabled && <input type="time" value={prefs.morningTime} onChange={setTime('morningTime')} style={s.timeInput} />}
            <input type="checkbox" checked={prefs.morningEnabled} onChange={() => toggle('morningEnabled')} style={s.check} />
          </div>
        </div>
        <div style={s.row}>
          <div>
            <strong style={{ fontSize: 14 }}>Evening check-in</strong>
            <p style={s.rowSub}>Reminder to log your daily progress</p>
          </div>
          <div style={s.rowRight}>
            {prefs.eveningEnabled && <input type="time" value={prefs.eveningTime} onChange={setTime('eveningTime')} style={s.timeInput} />}
            <input type="checkbox" checked={prefs.eveningEnabled} onChange={() => toggle('eveningEnabled')} style={s.check} />
          </div>
        </div>
        <div style={s.row}>
          <div>
            <strong style={{ fontSize: 14 }}>Overdue alerts</strong>
            <p style={s.rowSub}>Get notified when a todo passes its due date</p>
          </div>
          <input type="checkbox" checked={prefs.overdueEnabled} onChange={() => toggle('overdueEnabled')} style={s.check} />
        </div>
      </div>

      <button style={s.btn} onClick={() => onNext(prefs)}>Finish setup</button>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  wrap: { padding: '0 8px' },
  icon: { fontSize: 48, textAlign: 'center', display: 'block', marginBottom: 16 },
  heading: { fontSize: 22, fontWeight: 700, color: '#1a1a2e', margin: '0 0 10px', textAlign: 'center' },
  sub: { color: '#6b7280', lineHeight: 1.6, margin: '0 0 24px', fontSize: 14, textAlign: 'center' },
  rows: { display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 28 },
  row: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px', border: '1.5px solid #e5e7eb', borderRadius: 10 },
  rowSub: { margin: '2px 0 0', fontSize: 12, color: '#9ca3af' },
  rowRight: { display: 'flex', alignItems: 'center', gap: 8 },
  timeInput: { padding: '4px 6px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 },
  check: { width: 18, height: 18, cursor: 'pointer' },
  btn: { width: '100%', padding: '14px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 10, fontSize: 16, fontWeight: 600, cursor: 'pointer' },
};
