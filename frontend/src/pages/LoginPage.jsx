import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, ShieldCheck, Globe2, FileText } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { login, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email, password });
      toast.success('Welcome back to OmniAI!');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Link to="/">
          <Logo light size="lg" />
        </Link>

        <div style={{ maxWidth: 420 }}>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1.15 }}>
            Welcome back to grounded, multilingual support.
          </h2>
          <p style={{ marginTop: 16, color: '#cbd5e1', lineHeight: 1.7 }}>
            Access your saved personal websites, private organization workspaces, and verified RAG
            knowledge bases securely.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 32 }}>
            {[
              [ShieldCheck, 'Firebase-verified authentication & session persistence'],
              [Globe2, 'Instant multilingual policy answers with source citations'],
              [FileText, 'Your conversations are never saved by default'],
            ].map(([Icon, text]) => (
              <div key={text} className="flex items-center gap-3 text-sm" style={{ color: '#e2e8f0' }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: 'rgba(99,102,241,0.22)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#a5b4fc',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={17} />
                </span>
                <span>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs" style={{ color: '#64748b' }}>
          © {new Date().getFullYear()} OmniAI Platform
        </p>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <div style={{ marginBottom: 24 }}>
            <Link to="/" className="mb-4" style={{ display: 'inline-block' }}>
              <Logo size="sm" />
            </Link>
            <h1 style={{ fontSize: '1.55rem', fontWeight: 800 }}>Sign in to your account</h1>
            <p className="text-sm text-muted" style={{ marginTop: 6 }}>
              Enter your email and password to continue.
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div className="alert alert-warning mb-4 text-sm">
              Firebase Web SDK keys are not yet configured in <code>frontend/.env</code>. Copy{' '}
              <code>frontend/.env.example</code> and add your Firebase project credentials to enable
              authentication.
            </div>
          )}

          {error && (
            <div className="alert alert-error mb-4" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="field">
              <label className="field-label" htmlFor="login-email">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="field">
              <div className="flex items-center justify-between">
                <label className="field-label" htmlFor="login-password">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium"
                  style={{ color: 'var(--indigo-600)' }}
                >
                  Forgot password?
                </Link>
              </div>
              <div className="input-with-icon">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="input-icon-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg w-full mt-2" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={18} className="spin" /> Signing in...
                </>
              ) : (
                'Login'
              )}
            </button>
          </form>

          <p className="text-sm text-muted" style={{ marginTop: 22, textAlign: 'center' }}>
            New to OmniAI?{' '}
            <Link to="/register" className="font-semibold" style={{ color: 'var(--indigo-600)' }}>
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
