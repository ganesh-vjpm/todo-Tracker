import { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      navigate('/login?reset=1', { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg ?? 'Reset failed. The link may have expired.');
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div style={s.page}>
        <div style={s.card}>
          <p style={{ color: '#dc2626' }}>Invalid reset link.</p>
          <Link to="/forgot-password" style={s.link}>Request a new one</Link>
        </div>
      </div>
    );
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        <h1 style={s.logo}>DoTrack</h1>
        <h2 style={s.title}>Set new password</h2>
        <form onSubmit={handleSubmit} style={s.form}>
          <label style={s.label}>New password</label>
          <input style={s.input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="8+ characters" />
          <label style={s.label}>Confirm password</label>
          <input style={s.input} type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required placeholder="Repeat password" />
          {error && <p style={s.error}>{error}</p>}
          <button style={{ ...s.button, opacity: loading ? 0.6 : 1 }} type="submit" disabled={loading}>
            {loading ? 'Saving…' : 'Set password'}
          </button>
        </form>
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f6fa' },
  card: { background: '#fff', borderRadius: 16, padding: '40px 36px', width: 380, boxShadow: '0 4px 24px rgba(0,0,0,0.08)' },
  logo: { textAlign: 'center', color: '#4f46e5', margin: '0 0 4px', fontSize: 28, fontWeight: 800 },
  title: { textAlign: 'center', color: '#1a1a2e', margin: '0 0 28px', fontSize: 18, fontWeight: 600 },
  form: { display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 600, color: '#374151' },
  input: { padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14, outline: 'none', marginBottom: 12 },
  button: { padding: '12px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: 'pointer' },
  error: { color: '#dc2626', fontSize: 13, margin: '0 0 8px' },
  link: { color: '#4f46e5', fontSize: 13, textDecoration: 'none' },
};
