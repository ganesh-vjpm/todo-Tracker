interface Props { onNext: (plan: 'free' | 'trial') => void; }

export default function PlanStep({ onNext }: Props) {
  return (
    <div style={s.wrap}>
      <div style={s.icon}>🚀</div>
      <h2 style={s.heading}>Choose your plan</h2>
      <p style={s.sub}>Start free or try Pro for 14 days — no credit card required.</p>

      <div style={s.cards}>
        <div style={s.card}>
          <div style={s.planName}>Free</div>
          <div style={s.price}>$0 <span style={s.priceUnit}>forever</span></div>
          <ul style={s.list}>
            {['5 active todos','3 sub-todos per todo','7 days history','Basic analytics'].map((f) => (
              <li key={f} style={s.listItem}><span style={s.check}>✓</span>{f}</li>
            ))}
          </ul>
          <button style={s.freeBtn} onClick={() => onNext('free')}>Continue with Free</button>
        </div>

        <div style={{ ...s.card, ...s.cardPro }}>
          <div style={s.popularPill}>Recommended</div>
          <div style={s.planName}>Pro Trial ⭐</div>
          <div style={s.price}>Free <span style={s.priceUnit}>for 14 days</span></div>
          <ul style={s.list}>
            {['Unlimited todos & sub-todos','Full history & analytics','Focus Mode timer','Weekly Review','Progress Forecasting','Todo Templates','Data export (PDF/CSV)'].map((f) => (
              <li key={f} style={s.listItem}><span style={{ ...s.check, color: '#4f46e5' }}>✓</span>{f}</li>
            ))}
          </ul>
          <button style={s.proBtn} onClick={() => onNext('trial')}>Start 14-day free trial</button>
          <p style={{ fontSize: 11, color: '#9ca3af', textAlign: 'center', margin: '8px 0 0' }}>No credit card · Cancel anytime</p>
        </div>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  wrap: { textAlign: 'center' },
  icon: { fontSize: 40, marginBottom: 12 },
  heading: { fontSize: 22, fontWeight: 700, color: '#1a1a2e', margin: '0 0 8px' },
  sub: { fontSize: 14, color: '#6b7280', margin: '0 0 20px', lineHeight: 1.5 },
  cards: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, textAlign: 'left' },
  card: { border: '1.5px solid #e5e7eb', borderRadius: 12, padding: '16px', position: 'relative' },
  cardPro: { border: '2px solid #4f46e5', background: '#fafbff' },
  popularPill: { position: 'absolute', top: -10, left: '50%', transform: 'translateX(-50%)', background: '#4f46e5', color: '#fff', fontSize: 10, fontWeight: 700, padding: '2px 10px', borderRadius: 20, whiteSpace: 'nowrap' },
  planName: { fontSize: 15, fontWeight: 700, color: '#1a1a2e', marginBottom: 6 },
  price: { fontSize: 20, fontWeight: 800, color: '#4f46e5', marginBottom: 12 },
  priceUnit: { fontSize: 12, color: '#9ca3af', fontWeight: 400 },
  list: { listStyle: 'none', padding: 0, margin: '0 0 14px', display: 'flex', flexDirection: 'column', gap: 6 },
  listItem: { fontSize: 12, color: '#374151', display: 'flex', alignItems: 'center', gap: 5 },
  check: { color: '#10b981', fontWeight: 700, flexShrink: 0 },
  freeBtn: { width: '100%', padding: '10px', background: '#f3f4f6', color: '#374151', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  proBtn: { width: '100%', padding: '10px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 700 },
};
