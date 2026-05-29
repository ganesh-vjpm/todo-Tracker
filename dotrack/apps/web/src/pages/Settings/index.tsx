import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAppDispatch, useAppSelector } from '../../store';
import { clearCredentials, setCredentials } from '../../store/slices/authSlice';
import type { User } from '@dotrack/shared';

type Tab = 'profile' | 'notifications' | 'appearance' | 'billing' | 'security' | 'data';

const COMMON_TZ = [
  'UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Asia/Kolkata', 'Asia/Singapore',
  'Asia/Tokyo', 'Australia/Sydney',
];

export default function Settings() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const [tab, setTab] = useState<Tab>('profile');
  const [profile, setProfile] = useState({ name: user?.name ?? '', timezone: user?.timezone ?? 'UTC' });
  const [notifPrefs, setNotifPrefs] = useState({
    morningEnabled: true, morningTime: '06:00',
    eveningEnabled: true, eveningTime: '21:00',
    overdueEnabled: true, emailEnabled: true, pushEnabled: true,
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(user?.preferences?.theme ?? 'light');
  const [progressView, setProgressView] = useState<'percentage' | 'pie'>(user?.preferences?.defaultProgressView ?? 'percentage');
  const [weekStart, setWeekStart] = useState<'monday' | 'sunday'>(user?.preferences?.weekStartDay ?? 'monday');
  const [keyboardShortcuts, setKeyboardShortcuts] = useState<boolean>(user?.preferences?.keyboardShortcuts !== false);
  const [focusHoursEnabled, setFocusHoursEnabled] = useState<boolean>(user?.preferences?.focusHours?.enabled ?? false);
  const [focusStart, setFocusStart] = useState<string>(user?.preferences?.focusHours?.start ?? '22:00');
  const [focusEnd, setFocusEnd] = useState<string>(user?.preferences?.focusHours?.end ?? '08:00');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  // Security state
  const [sessions, setSessions] = useState<Array<{ id: string; device_info: string; created_at: string; last_active_at: string }>>([]);
  const [twoFaStatus, setTwoFaStatus] = useState(false);
  const [twoFaSetup, setTwoFaSetup] = useState<{ qrCodeUrl: string; secret: string } | null>(null);
  const [totpInput, setTotpInput] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.avatar_url ?? null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [subscription, setSubscription] = useState<{ plan: string; status: string; trial_ends_at: string | null; current_period_end: string | null } | null>(null);

  useEffect(() => {
    api.get('/subscription').then((r) => setSubscription(r.data.data)).catch(() => {});
    api.get('/auth/sessions').then((r) => setSessions(r.data.data)).catch(() => {});
    api.get('/users/me').then((r) => setTwoFaStatus(r.data.data.two_fa_enabled ?? false)).catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.preferences?.notifications) {
      setNotifPrefs((p) => ({ ...p, ...user.preferences.notifications }));
    }
  }, [user]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch('/users/me', profile);
      if (user) {
        dispatch(setCredentials({ user: { ...user, ...data.data } as User, accessToken: localStorage.getItem('accessToken') ?? '', refreshToken: localStorage.getItem('refreshToken') ?? '' }));
      }
      flashSaved();
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  }

  async function saveNotifications(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/notifications/settings', notifPrefs);
      flashSaved();
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  }

  async function saveAppearance(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/users/me', { preferences: { ...user?.preferences, theme, defaultProgressView: progressView, weekStartDay: weekStart, keyboardShortcuts, focusHours: { enabled: focusHoursEnabled, start: focusStart, end: focusEnd } } });
      flashSaved();
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  }

  async function deleteAccount() {
    if (!confirm('Schedule account deletion? This cannot be undone within 30 days.')) return;
    await api.delete('/users/me');
    dispatch(clearCredentials());
    navigate('/login', { replace: true });
  }

  async function logout() {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    dispatch(clearCredentials());
    navigate('/login', { replace: true });
  }

  function flashSaved() { setSaved(true); setTimeout(() => setSaved(false), 2000); }

  const toggleNotif = (key: string) =>
    setNotifPrefs((p) => ({ ...p, [key]: !p[key as keyof typeof p] }));

  return (
    <div style={s.page}>
      <h1 style={s.title}>Settings</h1>

      <div style={s.layout}>
        {/* Sidebar */}
        <nav style={s.nav}>
          {(['profile', 'notifications', 'appearance', 'billing', 'security', 'data'] as Tab[]).map((t) => (
            <button key={t} style={{ ...s.navItem, ...(tab === t ? s.navItemActive : {}) }} onClick={() => setTab(t)}>
              {{ profile: '👤 Profile', notifications: '🔔 Notifications', appearance: '🎨 Appearance', billing: '💳 Billing', security: '🔒 Security', data: '🗂 Data & Privacy' }[t]}
            </button>
          ))}
          <button style={s.logoutBtn} onClick={logout}>Sign out</button>
        </nav>

        {/* Content */}
        <div style={s.content}>
          {saved && <div style={s.savedBanner}>Saved!</div>}

          {tab === 'profile' && (
            <form onSubmit={saveProfile}>
              <h2 style={s.sectionTitle}>Profile</h2>

              {/* AUTH-08/09: Avatar upload */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                <div style={{ width: 64, height: 64, borderRadius: '50%', overflow: 'hidden', background: '#4f46e5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {avatarPreview
                    ? <img src={avatarPreview} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span style={{ color: '#fff', fontSize: 24, fontWeight: 700 }}>{user?.name?.charAt(0)?.toUpperCase()}</span>}
                </div>
                <div>
                  <label style={{ ...s.saveBtn, cursor: 'pointer', display: 'inline-block', padding: '7px 16px' }}>
                    {avatarUploading ? 'Uploading…' : 'Change photo'}
                    <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={async (e) => {
                      const file = e.target.files?.[0]; if (!file) return;
                      if (file.size > 5 * 1024 * 1024) { alert('File must be under 5MB'); return; }
                      setAvatarUploading(true);
                      try {
                        const fd = new FormData(); fd.append('avatar', file);
                        const { data } = await api.post('/auth/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                        setAvatarPreview(data.data.avatar_url);
                      } catch { alert('Upload failed'); }
                      finally { setAvatarUploading(false); }
                    }} />
                  </label>
                  <p style={{ fontSize: 12, color: '#9ca3af', margin: '4px 0 0' }}>JPG, PNG or WebP · max 5MB</p>
                </div>
              </div>

              <label style={s.label}>Full name</label>
              <input style={s.input} value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} required />
              <label style={s.label}>Timezone</label>
              <select style={s.select} value={profile.timezone} onChange={(e) => setProfile((p) => ({ ...p, timezone: e.target.value }))}>
                {COMMON_TZ.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
              </select>
              <p style={s.hint}>Email: {user?.email}</p>
              <button style={s.saveBtn} type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
            </form>
          )}

          {tab === 'notifications' && (
            <form onSubmit={saveNotifications}>
              <h2 style={s.sectionTitle}>Notifications</h2>
              {[
                { key: 'morningEnabled', label: 'Morning briefing', timeKey: 'morningTime' },
                { key: 'eveningEnabled', label: 'Evening check-in', timeKey: 'eveningTime' },
              ].map(({ key, label, timeKey }) => (
                <div key={key} style={s.notifRow}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input type="checkbox" checked={notifPrefs[key as keyof typeof notifPrefs] as boolean} onChange={() => toggleNotif(key)} />
                    <span style={{ fontSize: 14, fontWeight: 500 }}>{label}</span>
                  </div>
                  {notifPrefs[key as keyof typeof notifPrefs] && (
                    <input type="time" style={s.timeInput} value={notifPrefs[timeKey as keyof typeof notifPrefs] as string} onChange={(e) => setNotifPrefs((p) => ({ ...p, [timeKey]: e.target.value }))} />
                  )}
                </div>
              ))}
              <div style={s.notifRow}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input type="checkbox" checked={notifPrefs.overdueEnabled} onChange={() => toggleNotif('overdueEnabled')} />
                  <span style={{ fontSize: 14, fontWeight: 500 }}>Overdue alerts</span>
                </div>
              </div>
              <button style={s.saveBtn} type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save notifications'}</button>
            </form>
          )}

          {tab === 'appearance' && (
            <form onSubmit={saveAppearance}>
              <h2 style={s.sectionTitle}>Appearance</h2>

              <label style={s.label}>Theme</label>
              <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                {(['light', 'dark'] as const).map((t) => (
                  <button key={t} type="button" style={{ ...s.themeBtn, ...(theme === t ? s.themeBtnActive : {}) }} onClick={() => setTheme(t)}>
                    {t === 'light' ? '☀️ Light' : '🌙 Dark'}
                  </button>
                ))}
              </div>

              {/* SET-04: default progress view */}
              <label style={s.label}>Default progress view</label>
              <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                {(['percentage', 'pie'] as const).map((v) => (
                  <button key={v} type="button" style={{ ...s.themeBtn, ...(progressView === v ? s.themeBtnActive : {}) }} onClick={() => setProgressView(v)}>
                    {v === 'percentage' ? '📊 Percentage' : '🥧 Pie chart'}
                  </button>
                ))}
              </div>

              {/* SET-05: week start day */}
              <label style={s.label}>Week starts on</label>
              <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                {(['monday', 'sunday'] as const).map((d) => (
                  <button key={d} type="button" style={{ ...s.themeBtn, ...(weekStart === d ? s.themeBtnActive : {}) }} onClick={() => setWeekStart(d)}>
                    {d === 'monday' ? 'Monday' : 'Sunday'}
                  </button>
                ))}
              </div>

              {/* SET-15: Focus hours */}
              <label style={s.label}>Focus hours (silence all notifications)</label>
              <div style={s.notifRow}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input type="checkbox" checked={focusHoursEnabled} onChange={(e) => setFocusHoursEnabled(e.target.checked)} />
                  <span style={{ fontSize: 14, fontWeight: 500 }}>Enable focus hours</span>
                </div>
              </div>
              {focusHoursEnabled && (
                <div style={{ display: 'flex', gap: 12, marginBottom: 12, marginTop: 8 }}>
                  <div>
                    <label style={s.label}>From</label>
                    <input type="time" style={s.timeInput} value={focusStart} onChange={(e) => setFocusStart(e.target.value)} />
                  </div>
                  <div>
                    <label style={s.label}>To</label>
                    <input type="time" style={s.timeInput} value={focusEnd} onChange={(e) => setFocusEnd(e.target.value)} />
                  </div>
                </div>
              )}

              {/* SET-17: Keyboard shortcuts */}
              <label style={s.label}>Keyboard shortcuts</label>
              <div style={s.notifRow}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input type="checkbox" checked={keyboardShortcuts} onChange={(e) => setKeyboardShortcuts(e.target.checked)} />
                  <span style={{ fontSize: 14, fontWeight: 500 }}>Enable keyboard shortcuts</span>
                </div>
              </div>
              <div style={{ fontSize: 12, color: '#9ca3af', margin: '8px 0 16px', lineHeight: 1.6 }}>
                <strong>G then H</strong>  Dashboard · <strong>G then T</strong> My Todos · <strong>G then A</strong> Analytics
                · <strong>/</strong> Search · <strong>N</strong> New Todo
              </div>

              <button style={s.saveBtn} type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save appearance'}</button>
            </form>
          )}

          {tab === 'billing' && (
            <div>
              <h2 style={s.sectionTitle}>Subscription & Billing</h2>
              {subscription ? (
                <div>
                  <div style={{ background: '#f9fafb', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '16px 18px', marginBottom: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1a2e', marginBottom: 4 }}>
                          {subscription.plan === 'free' ? 'Free Plan' : subscription.plan === 'pro' ? 'Pro Plan ⭐' : 'Team Plan 👥'}
                        </div>
                        <div style={{ fontSize: 13, color: '#6b7280' }}>
                          Status: <strong style={{ color: subscription.status === 'active' ? '#10b981' : subscription.status === 'trialing' ? '#4f46e5' : '#f59e0b' }}>{subscription.status}</strong>
                        </div>
                        {subscription.trial_ends_at && (
                          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>Trial ends: {new Date(subscription.trial_ends_at).toLocaleDateString()}</div>
                        )}
                        {subscription.current_period_end && subscription.plan !== 'free' && (
                          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>Next renewal: {new Date(subscription.current_period_end).toLocaleDateString()}</div>
                        )}
                      </div>
                      {subscription.plan !== 'free' && (
                        <button style={s.saveBtn} onClick={async () => {
                          try { const { data } = await api.post('/subscription/portal'); window.location.href = data.data.url; } catch { alert('Billing portal unavailable'); }
                        }}>Manage billing</button>
                      )}
                    </div>
                  </div>
                  {subscription.plan === 'free' && (
                    <div style={{ textAlign: 'center', padding: '20px 0' }}>
                      <p style={{ fontSize: 14, color: '#6b7280', marginBottom: 16 }}>Upgrade to Pro for unlimited todos, full analytics, and more.</p>
                      <button style={{ padding: '12px 28px', background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer', fontSize: 15, fontWeight: 700 }}
                        onClick={() => navigate('/pricing')}>View plans & pricing →</button>
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ color: '#9ca3af' }}>Loading billing info…</p>
              )}
            </div>
          )}

          {/* ── SECURITY TAB (AUTH-15, AUTH-04, SET-12, SET-13) ── */}
          {tab === 'security' && (
            <div>
              <h2 style={s.sectionTitle}>Security</h2>

              {/* AUTH-15: 2FA */}
              <div style={s.secSection}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ fontSize: 15 }}>Two-factor authentication (2FA)</strong>
                    <p style={{ fontSize: 13, color: '#6b7280', margin: '3px 0 0' }}>
                      Secure your account with an authenticator app (Google Authenticator, Authy)
                    </p>
                  </div>
                  <span style={{ ...s.statusBadge, background: twoFaStatus ? '#d1fae5' : '#f3f4f6', color: twoFaStatus ? '#065f46' : '#6b7280' }}>
                    {twoFaStatus ? 'Enabled' : 'Disabled'}
                  </span>
                </div>

                {!twoFaStatus && !twoFaSetup && (
                  <button style={{ ...s.saveBtn, marginTop: 12 }} onClick={async () => {
                    const { data } = await api.post('/auth/2fa/setup');
                    setTwoFaSetup(data.data);
                  }}>Enable 2FA</button>
                )}

                {twoFaSetup && !twoFaStatus && (
                  <div style={{ marginTop: 14 }}>
                    <p style={{ fontSize: 13, color: '#374151', marginBottom: 10 }}>
                      Scan this QR code with your authenticator app, then enter the 6-digit code below:
                    </p>
                    <img src={twoFaSetup.qrCodeUrl} alt="2FA QR code" style={{ width: 160, height: 160, marginBottom: 10 }} />
                    <p style={{ fontSize: 11, color: '#9ca3af', marginBottom: 10 }}>Manual key: <code>{twoFaSetup.secret}</code></p>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input style={{ ...s.input, width: 140 }} placeholder="000000" maxLength={6} value={totpInput} onChange={(e) => setTotpInput(e.target.value)} />
                      <button style={s.saveBtn} onClick={async () => {
                        try {
                          const { data } = await api.post('/auth/2fa/verify', { totp_code: totpInput });
                          setTwoFaStatus(true); setTwoFaSetup(null); setTotpInput('');
                          setBackupCodes(data.data.backupCodes);
                        } catch { alert('Invalid code. Try again.'); }
                      }}>Verify & enable</button>
                    </div>
                  </div>
                )}

                {twoFaStatus && (
                  <button style={{ ...s.deleteBtn, marginTop: 12 }} onClick={async () => {
                    const pwd = prompt('Enter your password to disable 2FA:');
                    if (!pwd) return;
                    try { await api.post('/auth/2fa/disable', { password: pwd }); setTwoFaStatus(false); }
                    catch { alert('Invalid password'); }
                  }}>Disable 2FA</button>
                )}
              </div>

              {/* AUTH-04: Backup codes */}
              <div style={s.secSection}>
                <strong style={{ fontSize: 15 }}>Recovery / Backup codes</strong>
                <p style={{ fontSize: 13, color: '#6b7280', margin: '3px 0 10px' }}>
                  Use these codes if you lose access to your authenticator app. Each code works once.
                </p>
                {backupCodes.length > 0 && (
                  <div style={s.codesGrid}>
                    {backupCodes.map((c) => <code key={c} style={s.codeChip}>{c}</code>)}
                  </div>
                )}
                <button style={{ ...s.saveBtn, marginTop: 10 }} onClick={async () => {
                  const pwd = prompt('Enter your password to regenerate backup codes:');
                  if (!pwd) return;
                  try {
                    const { data } = await api.post('/auth/backup-codes/regenerate', { password: pwd });
                    setBackupCodes(data.data.codes);
                  } catch { alert('Invalid password'); }
                }}>
                  {backupCodes.length > 0 ? 'Regenerate codes' : 'Generate backup codes'}
                </button>
              </div>

              {/* SET-13: Active sessions */}
              <div style={s.secSection}>
                <strong style={{ fontSize: 15 }}>Active sessions</strong>
                <p style={{ fontSize: 13, color: '#6b7280', margin: '3px 0 12px' }}>
                  These are all devices currently logged into your account.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {sessions.map((sess) => (
                    <div key={sess.id} style={s.sessionRow}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#1a1a2e' }}>{sess.device_info ?? 'Unknown device'}</div>
                        <div style={{ fontSize: 11, color: '#9ca3af' }}>
                          Created {new Date(sess.created_at).toLocaleDateString()} · Last active {new Date(sess.last_active_at).toLocaleDateString()}
                        </div>
                      </div>
                      <button style={s.revokeBtn} onClick={async () => {
                        await api.delete(`/auth/sessions/${sess.id}`);
                        setSessions((prev) => prev.filter((s) => s.id !== sess.id));
                      }}>Revoke</button>
                    </div>
                  ))}
                </div>
                <button style={{ ...s.deleteBtn, marginTop: 12 }} onClick={async () => {
                  if (!confirm('Log out from all devices?')) return;
                  await api.post('/auth/logout-all');
                  setSessions([]);
                }}>Log out all devices</button>
              </div>
            </div>
          )}

          {tab === 'data' && (
            <div>
              <h2 style={s.sectionTitle}>Data & Privacy</h2>
              <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 20, lineHeight: 1.6 }}>
                Export your data or request account deletion. Deleted accounts are removed within 30 days.
              </p>
              {/* SET-11: revisit onboarding */}
              <button style={{ ...s.exportBtn, cursor: 'pointer', border: 'none', marginBottom: 16 }} onClick={() => { api.patch('/users/me', { onboarding_completed: false }).then(() => { window.location.href = '/onboarding'; }); }}>↩ Revisit onboarding</button>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 28 }}>
                <a href="/api/v1/export/all/csv" style={s.exportBtn}>Export all (CSV)</a>
                <a href="/api/v1/export/all/pdf" style={s.exportBtn}>Export all (PDF)</a>
              </div>
              <hr style={{ border: 'none', borderTop: '1px solid #f3f4f6', marginBottom: 20 }} />
              <button style={s.deleteBtn} onClick={deleteAccount}>Delete account</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { width: '100%', fontFamily: 'system-ui, sans-serif' },
  title: { fontSize: 24, fontWeight: 700, color: '#1a1a2e', margin: '0 0 24px' },
  layout: { display: 'flex', gap: 24, alignItems: 'flex-start' },
  nav: { display: 'flex', flexDirection: 'column', gap: 4, minWidth: 180 },
  navItem: { padding: '10px 14px', background: 'none', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, color: '#6b7280', textAlign: 'left' },
  navItemActive: { background: '#eef2ff', color: '#4f46e5', fontWeight: 600 },
  logoutBtn: { padding: '10px 14px', background: 'none', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, color: '#dc2626', textAlign: 'left', marginTop: 'auto' },
  content: { flex: 1, background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 14, padding: '24px' },
  savedBanner: { background: '#d1fae5', color: '#065f46', borderRadius: 8, padding: '8px 14px', fontSize: 13, fontWeight: 600, marginBottom: 16 },
  sectionTitle: { fontSize: 17, fontWeight: 700, color: '#1a1a2e', margin: '0 0 18px' },
  label: { fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5, marginTop: 12 },
  input: { width: '100%', padding: '9px 11px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' },
  select: { width: '100%', padding: '9px 11px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14 },
  hint: { fontSize: 12, color: '#9ca3af', margin: '8px 0 16px' },
  saveBtn: { marginTop: 16, padding: '10px 20px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  notifRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #f9fafb' },
  timeInput: { padding: '5px 8px', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 13 },
  themeBtn: { padding: '10px 20px', border: '2px solid #e5e7eb', borderRadius: 10, background: '#fff', cursor: 'pointer', fontSize: 14 },
  themeBtnActive: { borderColor: '#4f46e5', background: '#eef2ff', color: '#4f46e5', fontWeight: 600 },
  exportBtn: { padding: '9px 16px', background: '#f3f4f6', color: '#374151', borderRadius: 8, textDecoration: 'none', fontSize: 13, fontWeight: 500 },
  deleteBtn: { padding: '10px 18px', background: '#fef2f2', color: '#dc2626', border: '1.5px solid #fca5a5', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600 },
  // Security tab
  secSection: { background: '#f9fafb', border: '1.5px solid #f3f4f6', borderRadius: 12, padding: '16px', marginBottom: 16 },
  statusBadge: { fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 20 },
  codesGrid: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginBottom: 8 },
  codeChip: { background: '#1a1a2e', color: '#a5b4fc', borderRadius: 6, padding: '5px 8px', fontSize: 13, fontFamily: 'monospace', textAlign: 'center' },
  sessionRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', border: '1px solid #f3f4f6', borderRadius: 8, padding: '10px 14px' },
  revokeBtn: { padding: '5px 12px', background: '#fef2f2', color: '#dc2626', border: '1px solid #fca5a5', borderRadius: 6, cursor: 'pointer', fontSize: 12 },
};
