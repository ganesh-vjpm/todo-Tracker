import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../store';
import { clearCredentials } from '../../../store/slices/authSlice';
import api from '../../../services/api';
import UpgradeModal from '../../common/UpgradeModal';

const NAV = [
  { to: '/',               icon: '🏠', label: 'Dashboard'      },
  { to: '/todos',          icon: '✅', label: 'My Todos'       },
  { to: '/analytics',      icon: '📊', label: 'Analytics'      },
  { to: '/weekly-review',  icon: '📋', label: 'Weekly Review'  },
  { to: '/history',        icon: '📅', label: 'History'        },
  { to: '/search',         icon: '🔍', label: 'Search'         },
  { to: '/settings',       icon: '⚙️', label: 'Settings'       },
];

const PLAN_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  free:  { bg: '#f3f4f6', text: '#6b7280', label: 'Free' },
  pro:   { bg: '#eef2ff', text: '#4f46e5', label: 'Pro ⭐' },
  team:  { bg: '#f0fdf4', text: '#059669', label: 'Team 👥' },
};

export default function Sidebar() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const [plan, setPlan] = useState<string>('free');
  const [showUpgrade, setShowUpgrade] = useState(false);

  useEffect(() => {
    api.get('/subscription').then((r) => setPlan(r.data.data.plan)).catch(() => {});
  }, []);

  async function logout() {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    dispatch(clearCredentials());
    navigate('/login', { replace: true });
  }

  const planStyle = PLAN_COLORS[plan] ?? PLAN_COLORS.free;

  return (
    <>
      <aside style={s.sidebar}>
        {/* Logo */}
        <div style={s.logo}>
          <span style={s.logoIcon}>🎯</span>
          <span style={s.logoText}>DoTrack</span>
        </div>

        {/* Nav links */}
        <nav style={s.nav}>
          {NAV.map(({ to, icon, label }) => (
            <NavLink key={to} to={to} end={to === '/'}
              style={({ isActive }) => ({ ...s.link, ...(isActive ? s.linkActive : {}) })}>
              <span style={s.linkIcon}>{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Plan badge + upgrade CTA */}
        <div style={s.planSection}>
          <div style={{ ...s.planBadge, background: planStyle.bg, color: planStyle.text }}>
            {planStyle.label}
          </div>
          {plan === 'free' && (
            <button style={s.upgradeBtn} onClick={() => setShowUpgrade(true)}>
              ⭐ Upgrade to Pro
            </button>
          )}
          {plan !== 'free' && (
            <NavLink to="/settings?tab=billing" style={s.manageLink}>Manage plan →</NavLink>
          )}
        </div>

        {/* User + logout */}
        <div style={s.bottom}>
          <div style={s.userRow}>
            <div style={s.avatar}>{user?.name?.charAt(0)?.toUpperCase() ?? '?'}</div>
            <div style={s.userInfo}>
              <div style={s.userName}>{user?.name}</div>
              <div style={s.userEmail}>{user?.email}</div>
            </div>
          </div>
          <button style={s.logoutBtn} onClick={logout}>Sign out</button>
        </div>
      </aside>

      {showUpgrade && (
        <UpgradeModal
          reason="Upgrade to Pro to unlock unlimited todos, full analytics, and more."
          onClose={() => setShowUpgrade(false)}
        />
      )}
    </>
  );
}

const s: Record<string, React.CSSProperties> = {
  sidebar: { width: 220, minHeight: '100vh', background: '#1a1a2e', display: 'flex', flexDirection: 'column', padding: '24px 0', position: 'fixed', top: 0, left: 0, zIndex: 100 },
  logo: { display: 'flex', alignItems: 'center', gap: 10, padding: '0 20px', marginBottom: 28 },
  logoIcon: { fontSize: 24 },
  logoText: { fontSize: 20, fontWeight: 800, color: '#fff' },
  nav: { display: 'flex', flexDirection: 'column', gap: 2, flex: 1 },
  link: { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 20px', color: '#9ca3af', textDecoration: 'none', fontSize: 14, fontWeight: 500, borderRadius: '0 8px 8px 0', marginRight: 12 },
  linkActive: { background: '#4f46e5', color: '#fff' },
  linkIcon: { fontSize: 16, width: 20, textAlign: 'center' },
  planSection: { padding: '12px 16px', marginTop: 8 },
  planBadge: { display: 'inline-block', fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 20, marginBottom: 8 },
  upgradeBtn: { width: '100%', padding: '9px', background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 700 },
  manageLink: { fontSize: 12, color: '#9ca3af', textDecoration: 'none' },
  bottom: { padding: '12px 20px', borderTop: '1px solid #2d2d44' },
  userRow: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 },
  avatar: { width: 32, height: 32, borderRadius: '50%', background: '#4f46e5', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, flexShrink: 0 },
  userInfo: { overflow: 'hidden' },
  userName: { fontSize: 12, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  userEmail: { fontSize: 10, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  logoutBtn: { width: '100%', padding: '7px', background: 'transparent', border: '1px solid #2d2d44', color: '#9ca3af', borderRadius: 7, cursor: 'pointer', fontSize: 12 },
};
