import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        <h1 style={s.logo}>DoTrack</h1>
        <h2 style={s.title}>Reset your password</h2>
        {sent ? (
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: '#059669', fontSize: 14 }}>
              If that email exists, a reset link has been sent. Check your inbox.
            </p>
            <Link to="/login" style={s.link}>Back to sign in</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={s.form}>
            <label style={s.label}>Email address</label>
            <input
              style={s.input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
            {error && <p style={s.error}>{error}</p>}
            <button style={{ ...s.button, opacity: loading ? 0.6 : 1 }} type="submit" disabled={loading}>
              {loading ? 'Sending…' : 'Send reset link'}
            </button>
            <div style={s.links}>
              <Link to="/login" style={s.link}>Back to sign in</Link>
            </div>
          </form>
        )}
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
  links: { display: 'flex', justifyContent: 'center', marginTop: 16 },
  link: { color: '#4f46e5', fontSize: 13, textDecoration: 'none', fontWeight: 600 },
};
