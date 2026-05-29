import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAppDispatch } from '../../store';
import { setCredentials } from '../../store/slices/authSlice';

export default function Signup() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!accepted) { setError('You must accept the terms of service.'); return; }
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/signup', { ...form, acceptedTerms: true });
      dispatch(setCredentials({
        user: data.data.user,
        accessToken: data.data.tokens.accessToken,
        refreshToken: data.data.tokens.refreshToken,
      }));
      navigate('/onboarding', { replace: true });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg ?? 'Sign up failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        <h1 style={s.logo}>DoTrack</h1>
        <h2 style={s.title}>Create your account</h2>
        <form onSubmit={handleSubmit} style={s.form}>
          {([['name', 'Full name', 'text', 'Your name'], ['email', 'Email', 'email', 'you@example.com'], ['password', 'Password', 'password', '8+ characters']] as const).map(([field, label, type, ph]) => (
            <div key={field}>
              <label style={s.label}>{label}</label>
              <input style={s.input} type={type} value={(form as Record<string, string>)[field]} onChange={set(field)} required placeholder={ph} />
            </div>
          ))}
          <label style={{ ...s.label, display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
            I accept the terms of service
          </label>
          {error && <p style={s.error}>{error}</p>}
          <button style={{ ...s.button, opacity: loading ? 0.6 : 1 }} type="submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <div style={s.links}>
          <span style={{ color: '#888', fontSize: 13 }}>Already have an account?</span>
          <Link to="/login" style={s.link}>Sign in</Link>
        </div>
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
  input: { width: '100%', padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 14, outline: 'none', marginTop: 4, marginBottom: 10, boxSizing: 'border-box' },
  button: { marginTop: 8, padding: '12px', background: '#4f46e5', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: 'pointer' },
  error: { color: '#dc2626', fontSize: 13, margin: '0 0 8px' },
  links: { display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 },
  link: { color: '#4f46e5', fontSize: 13, textDecoration: 'none', fontWeight: 600 },
};
