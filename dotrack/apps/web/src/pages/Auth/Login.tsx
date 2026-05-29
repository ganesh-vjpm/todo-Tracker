import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAppDispatch } from '../../store';
import { setCredentials } from '../../store/slices/authSlice';

export default function Login() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // AUTH-15: 2FA step
  const [requires2FA, setRequires2FA] = useState(false);
  const [userId2FA, setUserId2FA] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [backupCode, setBackupCode] = useState('');
  const [use2FABackup, setUse2FABackup] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });

      // AUTH-15: server signals 2FA required
      if (data.requires_2fa) {
        setUserId2FA(data.data.userId);
        setRequires2FA(true);
        return;
      }

      dispatch(setCredentials({
        user: data.data.user,
        accessToken: data.data.tokens.accessToken,
        refreshToken: data.data.tokens.refreshToken,
      }));
      const onboardingDone = (data.data.user as { onboarding_completed?: boolean }).onboarding_completed;
      navigate(onboardingDone ? '/' : '/onboarding', { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg ?? 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handle2FASubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (use2FABackup) {
        // AUTH-04: recovery code path
        const { data } = await api.post('/auth/recovery-code', { userId: userId2FA, code: backupCode });
        dispatch(setCredentials({
          user: { id: userId2FA } as never,
          accessToken: data.data.accessToken,
          refreshToken: data.data.refreshToken,
        }));
        // Reload to get full user
        window.location.replace('/');
        return;
      }

      // Re-login with TOTP code
      const { data } = await api.post('/auth/login', { email, password, totp_code: totpCode });
      dispatch(setCredentials({
        user: data.data.user,
        accessToken: data.data.tokens.accessToken,
        refreshToken: data.data.tokens.refreshToken,
      }));
      const onboardingDone = (data.data.user as { onboarding_completed?: boolean }).onboarding_completed;
      navigate(onboardingDone ? '/' : '/onboarding', { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg ?? 'Invalid code. Try again.');
    } finally {
      setLoading(false);
    }
  }

  // ── 2FA challenge screen ──
  if (requires2FA) {
    return (
      <div style={styles.page}>
        <div style={styles.card}>
          <h1 style={styles.logo}>DoTrack</h1>
          <h2 style={styles.title}>Two-factor authentication</h2>
          {!use2FABackup ? (
            <form onSubmit={handle2FASubmit} style={styles.form}>
              <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
                Enter the 6-digit code from your authenticator app.
              </p>
              <input
                style={{ ...styles.input, letterSpacing: 6, textAlign: 'center', fontSize: 20, fontWeight: 700 }}
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                autoFocus
                required
              />
              {error && <p style={styles.error}>{error}</p>}
              <button style={{ ...styles.button, opacity: loading ? 0.6 : 1 }} type="submit" disabled={loading}>
                {loading ? 'Verifying…' : 'Verify'}
              </button>
              <div style={styles.links}>
                <button type="button" style={{ background: 'none', border: 'none', color: '#4f46e5', fontSize: 13, cursor: 'pointer' }}
                  onClick={() => setUse2FABackup(true)}>
                  Use backup code instead
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handle2FASubmit} style={styles.form}>
              <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 16 }}>
                Enter one of your 10-character backup/recovery codes.
              </p>
              <input
                style={{ ...styles.input, fontFamily: 'monospace', letterSpacing: 2 }}
                type="text"
                placeholder="XXXX-XXXX"
                value={backupCode}
                onChange={(e) => setBackupCode(e.target.value.toUpperCase())}
                required
              />
              {error && <p style={styles.error}>{error}</p>}
              <button style={{ ...styles.button, opacity: loading ? 0.6 : 1 }} type="submit" disabled={loading}>
                {loading ? 'Verifying…' : 'Use backup code'}
              </button>
              <div style={styles.links}>
                <button type="button" style={{ background: 'none', border: 'none', color: '#4f46e5', fontSize: 13, cursor: 'pointer' }}
                  onClick={() => setUse2FABackup(false)}>
                  Back to authenticator code
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ── Normal login screen ──
  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.logo}>DoTrack</h1>
        <h2 style={styles.title}>Welcome back</h2>
        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>Email</label>
          <input
            style={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="you@example.com"
          />
          <label style={styles.label}>Password</label>
          <input
            style={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="••••••••"
          />
          {error && <p style={styles.error}>{error}</p>}
          <button style={{ ...styles.button, opacity: loading ? 0.6 : 1 }} type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <div style={styles.links}>
          <Link to="/forgot-password" style={styles.link}>Forgot password?</Link>
          <span style={{ color: '#888' }}>·</span>
          <Link to="/signup" style={styles.link}>Create account</Link>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f6fa' },
  card: { background: '#fff', borderRadius: 16, padding: '40px 36px', width: 380, boxShadow: '0 4px 24px rgba(0,0,0,0.08)' },
  logo: { textAlign: 'center', color: '#4f46e5', margin: '0 0 4px', fontSize: 28, fontWeight: 800 },
  title: { textAlign: 'center', color: '#1a1a2e', margin: '0 0 28px', fontSize: 18, fontWeight: 600 },
  form: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 2 },
  input: { padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14, outline: 'none', marginBottom: 12 },
  button: { marginTop: 8, padding: '12px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: 'pointer' },
  error: { color: '#dc2626', fontSize: 13, margin: '0 0 8px' },
  links: { display: 'flex', justifyContent: 'center', gap: 12, marginTop: 20 },
  link: { color: '#4f46e5', fontSize: 13, textDecoration: 'none' },
};
