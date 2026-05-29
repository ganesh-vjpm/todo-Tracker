import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAppSelector } from '../../store';

const FEATURES = [
  { name: 'Active todos', free: '5', pro: 'Unlimited', team: 'Unlimited' },
  { name: 'Sub-todos per todo', free: '3', pro: 'Unlimited', team: 'Unlimited' },
  { name: 'History', free: '7 days', pro: 'Forever', team: 'Forever' },
  { name: 'Analytics', free: 'Basic', pro: 'Full', team: 'Full' },
  { name: 'Notifications', free: 'Basic', pro: 'Full custom', team: 'Full custom' },
  { name: 'Focus Mode timer', free: '✕', pro: '✓', team: '✓' },
  { name: 'Weekly Review', free: '✕', pro: '✓', team: '✓' },
  { name: 'Progress Forecasting', free: '✕', pro: '✓', team: '✓' },
  { name: 'Todo Templates', free: '✕', pro: '✓', team: '✓' },
  { name: 'Data Export (PDF/CSV)', free: '✕', pro: '✓', team: '✓' },
  { name: 'AI Daily Coach', free: '✕', pro: '✓ (coming soon)', team: '✓ (coming soon)' },
  { name: 'Team Workspace', free: '✕', pro: '✕', team: '✓' },
  { name: 'Task Assignment', free: '✕', pro: '✕', team: '✓' },
  { name: 'Team Dashboard', free: '✕', pro: '✕', team: '✓' },
];

export default function Pricing() {
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const [interval, setInterval] = useState<'monthly' | 'annual'>('annual');
  const [loading, setLoading] = useState<string | null>(null);
  const [trialLoading, setTrialLoading] = useState(false);

  async function startTrial() {
    if (!user) { navigate('/signup'); return; }
    setTrialLoading(true);
    try {
      await api.post('/subscription/trial');
      navigate('/?upgraded=1');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      alert(msg ?? 'Could not start trial');
    } finally { setTrialLoading(false); }
  }

  async function upgrade(plan: string) {
    if (!user) { navigate('/signup'); return; }
    setLoading(plan);
    try {
      const { data } = await api.post('/subscription/checkout', { plan, interval });
      window.location.href = data.data.url;
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      alert(msg ?? 'Could not start checkout');
    } finally { setLoading(null); }
  }

  return (
    <div style={s.page}>
      <div style={s.hero}>
        <h1 style={s.heroTitle}>Simple, transparent pricing</h1>
        <p style={s.heroSub}>Start free. Upgrade when you're ready. Cancel anytime.</p>

        {/* Billing toggle */}
        <div style={s.toggleWrap}>
          <div style={s.toggle}>
            <button style={{ ...s.toggleBtn, ...(interval === 'monthly' ? s.toggleActive : {}) }} onClick={() => setInterval('monthly')}>Monthly</button>
            <button style={{ ...s.toggleBtn, ...(interval === 'annual' ? s.toggleActive : {}) }} onClick={() => setInterval('annual')}>
              Annual <span style={s.savePill}>Save 37%</span>
            </button>
          </div>
        </div>
      </div>

      {/* Plan cards */}
      <div style={s.cards}>
        {/* Free */}
        <div style={s.card}>
          <div style={s.cardBadge}>Free</div>
          <div style={s.cardPrice}><span style={s.bigPrice}>$0</span></div>
          <p style={s.cardDesc}>Perfect for getting started</p>
          <ul style={s.list}>
            {['5 active todos', '3 sub-todos per todo', '7 days history', 'Basic analytics', 'Web + Mobile'].map((f) => (
              <li key={f} style={s.listItem}><span style={s.check}>✓</span>{f}</li>
            ))}
          </ul>
          <button style={s.freeBtn} onClick={() => navigate(user ? '/' : '/signup')}>
            {user ? 'Current plan' : 'Get started free'}
          </button>
        </div>

        {/* Pro */}
        <div style={{ ...s.card, ...s.cardPro }}>
          <div style={s.popularPill}>Most Popular</div>
          <div style={s.cardBadge}>Pro</div>
          <div style={s.cardPrice}>
            <span style={{ ...s.bigPrice, color: '#4f46e5' }}>
              {interval === 'annual' ? '$59.99' : '$7.99'}
            </span>
            <span style={s.perPeriod}>/{interval === 'annual' ? 'year' : 'month'}</span>
          </div>
          {interval === 'annual' && <p style={s.annualEquiv}>~$5/month · billed annually</p>}
          <p style={s.cardDesc}>For serious goal achievers</p>
          <ul style={s.list}>
            {['Everything in Free', 'Unlimited todos', 'Unlimited sub-todos', 'Full history forever', 'Full analytics + charts', 'Focus Mode timer', 'Weekly Review', 'Progress Forecasting', 'Todo Templates (20)', 'PDF + CSV export', 'AI Daily Coach (soon)'].map((f) => (
              <li key={f} style={s.listItem}><span style={{ ...s.check, color: '#4f46e5' }}>✓</span>{f}</li>
            ))}
          </ul>
          <button style={s.trialBtnLg} onClick={startTrial} disabled={trialLoading}>
            {trialLoading ? 'Starting…' : 'Start 14-day free trial'}
          </button>
          <button style={s.proBtn} onClick={() => upgrade('pro')} disabled={!!loading}>
            {loading === 'pro' ? 'Redirecting…' : `Upgrade to Pro`}
          </button>
          <p style={s.noCard}>No credit card for trial</p>
        </div>

        {/* Team */}
        <div style={s.card}>
          <div style={s.cardBadge}>Team</div>
          <div style={s.cardPrice}>
            <span style={s.bigPrice}>{interval === 'annual' ? '$99.99' : '$12.99'}</span>
            <span style={s.perPeriod}>/user/{interval === 'annual' ? 'year' : 'month'}</span>
          </div>
          <p style={s.cardDesc}>For teams that track together</p>
          <ul style={s.list}>
            {['Everything in Pro', 'Team workspace', 'Task assignment', 'Shared project views', 'Team analytics dashboard', 'Role-based permissions (Owner/Admin/Member)'].map((f) => (
              <li key={f} style={s.listItem}><span style={s.check}>✓</span>{f}</li>
            ))}
          </ul>
          <button style={s.teamBtn} onClick={() => upgrade('team')} disabled={!!loading}>
            {loading === 'team' ? 'Redirecting…' : 'Get Team'}
          </button>
        </div>
      </div>

      {/* Feature comparison table */}
      <div style={s.tableWrap}>
        <h2 style={s.tableTitle}>Full comparison</h2>
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>Feature</th>
              <th style={{ ...s.th, textAlign: 'center' }}>Free</th>
              <th style={{ ...s.th, textAlign: 'center', color: '#4f46e5' }}>Pro</th>
              <th style={{ ...s.th, textAlign: 'center' }}>Team</th>
            </tr>
          </thead>
          <tbody>
            {FEATURES.map((f, i) => (
              <tr key={f.name} style={{ background: i % 2 === 0 ? '#f9fafb' : '#fff' }}>
                <td style={s.td}>{f.name}</td>
                <td style={{ ...s.td, textAlign: 'center', color: f.free === '✕' ? '#d1d5db' : '#374151' }}>{f.free}</td>
                <td style={{ ...s.td, textAlign: 'center', fontWeight: 600, color: f.pro === '✕' ? '#d1d5db' : '#4f46e5' }}>{f.pro}</td>
                <td style={{ ...s.td, textAlign: 'center', color: f.team === '✕' ? '#d1d5db' : '#374151' }}>{f.team}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer note — MON-09 */}
      <div style={s.footer}>
        <p>💳 Payments processed securely by <strong>Stripe</strong></p>
        <p>Full refund within 7 days of first charge · Cancel anytime · Annual plan billed once per year</p>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { maxWidth: 1000, margin: '0 auto', padding: '48px 24px', fontFamily: 'system-ui, sans-serif' },
  hero: { textAlign: 'center', marginBottom: 40 },
  heroTitle: { fontSize: 36, fontWeight: 800, color: '#1a1a2e', margin: '0 0 10px' },
  heroSub: { fontSize: 16, color: '#6b7280', margin: '0 0 28px' },
  toggleWrap: { display: 'flex', justifyContent: 'center' },
  toggle: { display: 'flex', background: '#f3f4f6', borderRadius: 12, padding: 3, gap: 3 },
  toggleBtn: { padding: '8px 24px', border: 'none', background: 'transparent', borderRadius: 9, cursor: 'pointer', fontSize: 15, color: '#6b7280' },
  toggleActive: { background: '#fff', color: '#1a1a2e', fontWeight: 700, boxShadow: '0 2px 6px rgba(0,0,0,0.1)' },
  savePill: { background: '#dcfce7', color: '#166534', borderRadius: 20, padding: '1px 8px', fontSize: 12, marginLeft: 6, fontWeight: 600 },
  cards: { display: 'grid', gridTemplateColumns: '1fr 1.1fr 1fr', gap: 16, marginBottom: 48, alignItems: 'start' },
  card: { border: '1.5px solid #e5e7eb', borderRadius: 16, padding: '24px 20px', position: 'relative' },
  cardPro: { border: '2px solid #4f46e5', background: '#fafbff' },
  popularPill: { position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', background: '#4f46e5', color: '#fff', fontSize: 12, fontWeight: 700, padding: '3px 14px', borderRadius: 20, whiteSpace: 'nowrap' },
  cardBadge: { fontSize: 17, fontWeight: 800, color: '#1a1a2e', marginBottom: 10 },
  cardPrice: { display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 4 },
  bigPrice: { fontSize: 32, fontWeight: 800, color: '#1a1a2e' },
  perPeriod: { fontSize: 14, color: '#9ca3af' },
  annualEquiv: { fontSize: 12, color: '#6b7280', margin: '0 0 6px' },
  cardDesc: { fontSize: 13, color: '#9ca3af', margin: '0 0 16px' },
  list: { listStyle: 'none', padding: 0, margin: '0 0 20px', display: 'flex', flexDirection: 'column', gap: 9 },
  listItem: { fontSize: 13, color: '#374151', display: 'flex', alignItems: 'center', gap: 6 },
  check: { color: '#10b981', fontWeight: 700, flexShrink: 0 },
  freeBtn: { width: '100%', padding: '11px', background: '#f3f4f6', color: '#374151', border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  trialBtnLg: { width: '100%', padding: '11px', background: '#ecfdf5', color: '#059669', border: '2px solid #6ee7b7', borderRadius: 9, cursor: 'pointer', fontSize: 14, fontWeight: 700, marginBottom: 8 },
  proBtn: { width: '100%', padding: '11px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 14, fontWeight: 700 },
  noCard: { fontSize: 11, color: '#9ca3af', textAlign: 'center', margin: '8px 0 0' },
  teamBtn: { width: '100%', padding: '11px', background: '#fff', color: '#4f46e5', border: '2px solid #4f46e5', borderRadius: 9, cursor: 'pointer', fontSize: 14, fontWeight: 700 },
  tableWrap: { background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 16, overflow: 'hidden', marginBottom: 32 },
  tableTitle: { fontSize: 20, fontWeight: 700, color: '#1a1a2e', margin: 0, padding: '20px 24px 16px' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '10px 16px', fontSize: 13, fontWeight: 700, color: '#374151', borderBottom: '1.5px solid #f3f4f6', textAlign: 'left' },
  td: { padding: '10px 16px', fontSize: 13, color: '#374151', borderBottom: '1px solid #f9fafb' },
  footer: { textAlign: 'center', color: '#9ca3af', fontSize: 13, lineHeight: 1.8 },
};
