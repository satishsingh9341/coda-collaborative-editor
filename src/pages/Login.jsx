import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(form.email, form.password);
      navigate(data?.user?.lastRoomId ? `/room/${data.user.lastRoomId}` : '/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (email) => {
    setError('');
    setLoading(true);
    try {
      const data = await login(email, 'password123');
      navigate(data?.user?.lastRoomId ? `/room/${data.user.lastRoomId}` : '/');
    } catch (err) {
      setError(err.response?.data?.error || 'Demo login failed. Make sure server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">coda</div>
        <p className="auth-subtitle">Real-Time Collaborative Code Editor</p>
        <h1 className="auth-title">Sign in</h1>
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              value={form.email}
              onChange={set('email')}
              placeholder="you@example.com"
              autoComplete="email"
              autoFocus
              required
            />
          </div>
          <div className="field">
            <label>Password</label>
            <input
              type="password"
              value={form.password}
              onChange={set('password')}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>
          {error && <div className="form-error">{error}</div>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="demo-login-box">
          <span className="demo-login-label">Quick Demo Login (Presentation)</span>
          <div className="demo-login-actions">
            <button
              type="button"
              className="btn-secondary demo-btn"
              disabled={loading}
              onClick={() => handleDemoLogin('student1@coda.dev')}
            >
              Demo Host
            </button>
            <button
              type="button"
              className="btn-secondary demo-btn"
              disabled={loading}
              onClick={() => handleDemoLogin('student2@coda.dev')}
            >
              Demo Guest
            </button>
          </div>
        </div>

        <p className="auth-footer">
          No account? <Link to="/register">Create one</Link>
        </p>
      </div>
    </div>
  );
}
