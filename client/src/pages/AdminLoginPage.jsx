import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock, LogIn } from 'lucide-react';
import { useAuth } from '../services/AuthContext';

export default function AdminLoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await login(email, password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '2rem 1rem',
        background:
          'radial-gradient(circle at 80% 20%, rgba(253, 232, 203, 0.72), transparent 45%), linear-gradient(155deg, #ffffff, #fde8cb)',
      }}
    >
      <div className="form-card" style={{ maxWidth: '440px', width: '100%', padding: '2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <img
            src="/images/chai-chaska-logo.jpg"
            alt="Chai Chaska Seal"
            style={{
              width: '88px',
              height: '88px',
              borderRadius: '50%',
              margin: '0 auto 0.75rem',
              border: '3px solid var(--cc-espresso)',
              boxShadow: '0 0 0 3px var(--cc-parchment)',
            }}
          />
          <h1 style={{ fontFamily: 'var(--font-display)', margin: '0 0 0.25rem', fontSize: '1.65rem' }}>
            Admin Portal
          </h1>
          <p style={{ margin: 0, color: 'var(--cc-text-muted)', fontSize: '0.9rem' }}>
            Sign in with your Chai Chaska staff credentials
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="admin-email">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="admin@chaichaska.co.in"
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="admin-password">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <LogIn size={17} /> {submitting ? 'Signing in...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div
          style={{
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--cc-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.84rem',
            color: 'var(--cc-text-muted)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Lock size={14} /> JWT Protected
          </span>
          <Link to="/" style={{ fontWeight: 700, color: 'var(--cc-espresso)' }}>
            ← Back to Website
          </Link>
        </div>
      </div>
    </section>
  );
}
