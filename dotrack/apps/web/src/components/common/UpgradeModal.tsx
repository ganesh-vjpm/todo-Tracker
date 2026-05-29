import { useState } from 'react';
import api from '../../services/api';

interface Props {
  reason: string;         // e.g. "You've reached the 5 todo limit"
  onClose: () => void;
}

const PLANS = [
  {
    id: 'pro',
    name: 'Pro',
    badge: '⭐',
    monthly: '$7.99',
    annual: '$59.99',
    annualNote: 'Save 37%',
    features: [
      'Unlimited todos',
      'Unlimited sub-todos',
      'Full history (forever)',
      'Full analytics + charts',
      'Focus Mode timer',
      'Weekly Review',
      'Progress Forecasting',
      'Todo Templates',
      'Data export (PDF/CSV)',
      'AI Daily Coach (coming soon)',
    ],
    highlight: true,
  },
  {
    id: 'team',
    name: 'Team',
    badge: '👥',
    monthly: '$12.99',
    annual: '$99.99',
    annualNote: 'per user/year',
    features: [
      'Everything in Pro',
      'Team workspace',
      'Task assignment',
      'Shared project views',
      'Team analytics dashboard',
      'Role-based permissions',
    ],
    highlight: false,
  },
];

export default function UpgradeModal({ reason, onClose }: Props) {
  const [interval, setInterval] = useState<'monthly' | 'annual'>('annual');
  const [loading, setLoading] = useState<string | null>(null);
  const [trialLoading, setTrialLoading] = useState(false);

  async function startTrial() {
    setTrialLoading(true);
    try {
      await api.post('/subscription/trial');
      window.location.reload(); // refresh user plan
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      alert(msg ?? 'Could not start trial');
    } finally { setTrialLoading(false); }
  }

  async function upgrade(planId: string) {
    setLoading(planId);
    try {
      const { data } = await api.post('/subscription/checkout', { plan: planId, interval });
      window.location.href = data.data.url; // redirect to Stripe checkout
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      alert(msg ?? 'Could not start checkout');
    } finally { setLoading(null); }
  }

  return (
    <div style={s.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={s.modal}>
        {/* Header */}
        <div style={s.header}>
          <div>
            <h2 style={s.title}>Upgrade to Pro</h2>
            <p style={s.reason}>{reason}</p>
          </div>
          <button style={s.closeBtn} onClick={onClose}>✕</button>
        </div>

        {/* 14-day trial CTA — MON-03 */}
        <div style={s.trialBanner}>
          <div>
            <strong style={{ color: '#065f46' }}>🎁 Try Pro free for 14 days</strong>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#047857' }}>No credit card required</p>
          </div>
          <button style={s.trialBtn} onClick={startTrial} disabled={trialLoading}>
            {trialLoading ? 'Starting…' : 'Start free trial'}
          </button>
        </div>

        {/* Billing interval toggle */}
        <div style={s.intervalToggle}>
          <button style={{ ...s.intervalBtn, ...(interval === 'monthly' ? s.intervalActive : {}) }}
            onClick={() => setInterval('monthly')}>Monthly</button>
          <button style={{ ...s.intervalBtn, ...(interval === 'annual' ? s.intervalActive : {}) }}
            onClick={() => setInterval('annual')}>
            Annual <span style={s.saveBadge}>Save 37%</span>
          </button>
        </div>

        {/* Plan cards */}
        <div style={s.plans}>
          {PLANS.map((plan) => (
            <div key={plan.id} style={{ ...s.planCard, ...(plan.highlight ? s.planHighlight : {}) }}>
              {plan.highlight && <div style={s.popularBadge}>Most Popular</div>}
              <div style={s.planHeader}>
                <span style={s.planIcon}>{plan.badge}</span>
                <span style={s.planName}>{plan.name}</span>
              </div>
              <div style={s.planPrice}>
                <span style={s.price}>{interval === 'annual' ? plan.annual : plan.monthly}</span>
                <span style={s.pricePer}>/{interval === 'annual' ? 'year' : 'month'}</span>
              </div>
              {interval === 'annual' && (
                <p style={s.annualNote}>{plan.annualNote}</p>
              )}
              <ul style={s.featureList}>
                {plan.features.map((f) => (
                  <li key={f} style={s.featureItem}>
                    <span style={{ color: '#10b981', marginRight: 6 }}>✓</span>{f}
                  </li>
                ))}
              </ul>
              <button
                style={{ ...s.upgradeBtn, ...(plan.highlight ? {} : s.upgradeBtnSecondary) }}
                onClick={() => upgrade(plan.id)}
                disabled={!!loading}
              >
                {loading === plan.id ? 'Redirecting…' : `Get ${plan.name}`}
              </button>
            </div>
          ))}
        </div>

        {/* MON-09 refund note */}
        <p style={s.refundNote}>💳 Payments via Stripe · Full refund within 7 days of first charge · Cancel anytime</p>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 },
  modal: { background: '#fff', borderRadius: 20, padding: '28px 28px 20px', width: '100%', maxWidth: 680, maxHeight: '90vh', overflowY: 'auto', fontFamily: 'system-ui, sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  title: { fontSize: 22, fontWeight: 800, color: '#1a1a2e', margin: '0 0 4px' },
  reason: { fontSize: 13, color: '#6b7280', margin: 0 },
  closeBtn: { background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#9ca3af', padding: 4 },
  trialBanner: { background: '#ecfdf5', border: '1.5px solid #6ee7b7', borderRadius: 12, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  trialBtn: { padding: '8px 18px', background: '#059669', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' },
  intervalToggle: { display: 'flex', background: '#f3f4f6', borderRadius: 10, padding: 3, gap: 3, marginBottom: 20, width: 'fit-content' },
  intervalBtn: { padding: '7px 20px', border: 'none', background: 'transparent', borderRadius: 8, cursor: 'pointer', fontSize: 14, color: '#6b7280' },
  intervalActive: { background: '#fff', color: '#1a1a2e', fontWeight: 700, boxShadow: '0 1px 4px rgba(0,0,0,0.1)' },
  saveBadge: { background: '#dcfce7', color: '#166534', borderRadius: 20, padding: '1px 7px', fontSize: 11, marginLeft: 6, fontWeight: 600 },
  plans: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 16 },
  planCard: { border: '1.5px solid #e5e7eb', borderRadius: 14, padding: '18px 16px', position: 'relative' },
  planHighlight: { border: '2px solid #4f46e5', background: '#fafbff' },
  popularBadge: { position: 'absolute', top: -11, left: 16, background: '#4f46e5', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 10px', borderRadius: 20 },
  planHeader: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 },
  planIcon: { fontSize: 20 },
  planName: { fontSize: 17, fontWeight: 700, color: '#1a1a2e' },
  planPrice: { display: 'flex', alignItems: 'baseline', gap: 3, marginBottom: 4 },
  price: { fontSize: 28, fontWeight: 800, color: '#4f46e5' },
  pricePer: { fontSize: 13, color: '#9ca3af' },
  annualNote: { fontSize: 12, color: '#6b7280', margin: '0 0 12px' },
  featureList: { listStyle: 'none', padding: 0, margin: '12px 0 16px', display: 'flex', flexDirection: 'column', gap: 7 },
  featureItem: { fontSize: 13, color: '#374151', display: 'flex', alignItems: 'center' },
  upgradeBtn: { width: '100%', padding: '11px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 9, cursor: 'pointer', fontSize: 14, fontWeight: 700 },
  upgradeBtnSecondary: { background: '#fff', color: '#4f46e5', border: '2px solid #4f46e5' },
  refundNote: { fontSize: 12, color: '#9ca3af', textAlign: 'center', margin: 0 },
};
