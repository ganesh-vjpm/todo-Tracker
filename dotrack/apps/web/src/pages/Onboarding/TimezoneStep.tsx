import { useState } from 'react';

interface Props { onNext: (tz: string) => void; initial: string; }

const COMMON_TZ = [
  'UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Sao_Paulo', 'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Moscow',
  'Asia/Kolkata', 'Asia/Colombo', 'Asia/Dhaka', 'Asia/Singapore', 'Asia/Tokyo',
  'Australia/Sydney', 'Pacific/Auckland',
];

export default function TimezoneStep({ onNext, initial }: Props) {
  const [tz, setTz] = useState(initial || Intl.DateTimeFormat().resolvedOptions().timeZone);

  return (
    <div style={s.wrap}>
      <div style={s.icon}>🌍</div>
      <h2 style={s.heading}>Your timezone</h2>
      <p style={s.sub}>We use this to send notifications at the right local time and to calculate your daily streaks correctly.</p>
      <select style={s.select} value={tz} onChange={(e) => setTz(e.target.value)}>
        {COMMON_TZ.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
      <button style={s.btn} onClick={() => onNext(tz)}>Continue</button>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  wrap: { textAlign: 'center', padding: '0 8px' },
  icon: { fontSize: 48, marginBottom: 16 },
  heading: { fontSize: 22, fontWeight: 700, color: '#1a1a2e', margin: '0 0 10px' },
  sub: { color: '#6b7280', lineHeight: 1.6, margin: '0 0 24px', fontSize: 14 },
  select: { width: '100%', padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14, marginBottom: 24, outline: 'none' },
  btn: { width: '100%', padding: '14px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 10, fontSize: 16, fontWeight: 600, cursor: 'pointer' },
};
