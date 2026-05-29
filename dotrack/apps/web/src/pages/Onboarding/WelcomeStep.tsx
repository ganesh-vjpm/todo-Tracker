interface Props { onNext: () => void; name: string; }

export default function WelcomeStep({ onNext, name }: Props) {
  return (
    <div style={s.wrap}>
      <div style={s.icon}>🎯</div>
      <h2 style={s.heading}>Welcome, {name}!</h2>
      <p style={s.sub}>
        DoTrack helps you build habits, complete tasks, and track real daily progress
        — with honest check-ins, streaks, and mood logs.
      </p>
      <ul style={s.list}>
        {['Set a goal with a due date', 'Plan each day with expected results', 'Check in every evening', 'Watch your streaks grow'].map((item) => (
          <li key={item} style={s.listItem}>✓ {item}</li>
        ))}
      </ul>
      <button style={s.btn} onClick={onNext}>Get started</button>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  wrap: { textAlign: 'center', padding: '0 8px' },
  icon: { fontSize: 56, marginBottom: 16 },
  heading: { fontSize: 26, fontWeight: 700, color: '#1a1a2e', margin: '0 0 12px' },
  sub: { color: '#6b7280', lineHeight: 1.6, margin: '0 0 24px', fontSize: 15 },
  list: { listStyle: 'none', padding: 0, margin: '0 0 32px', display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'left' },
  listItem: { color: '#374151', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 },
  btn: { width: '100%', padding: '14px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 10, fontSize: 16, fontWeight: 600, cursor: 'pointer' },
};
