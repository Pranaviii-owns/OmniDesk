import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { register, isFirebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include both letters and numbers.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({ fullName, email, password });
      toast.success('Account created successfully! Welcome to OmniAI.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please try again.');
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
            Create your OmniAI workspace in under a minute.
          </h2>
          <p style={{ marginTop: 16, color: '#cbd5e1', lineHeight: 1.7 }}>
            One account unlocks both Personal Customer Support for exploring company policies and
            Organization Support for building your own RAG-powered AI agent.
          </p>

          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: '32px 0 0',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {[
              'Passwords managed securely by Firebase Auth (never stored in MongoDB)',
              'Save custom websites inside your personal sector catalogue',
              'Upload PDF, DOCX, TXT policies and FAQs for your organization',
              'Multilingual grounded responses with clear source citations',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2 text-sm" style={{ color: '#e2e8f0' }}>
                <CheckCircle2 size={16} color="#818cf8" style={{ flexShrink: 0 }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs" style={{ color: '#64748b' }}>
          © {new Date().getFullYear()} OmniAI Platform
        </p>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <div style={{ marginBottom: 22 }}>
            <Link to="/" className="mb-4" style={{ display: 'inline-block' }}>
              <Logo size="sm" />
            </Link>
            <h1 style={{ fontSize: '1.55rem', fontWeight: 800 }}>Create your account</h1>
            <p className="text-sm text-muted" style={{ marginTop: 6 }}>
              Start exploring verified policies or building your AI support agent.
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div className="alert alert-warning mb-4 text-sm">
              Firebase Web SDK keys are not yet configured in <code>frontend/.env</code>. Add your
              Firebase project settings to enable registration.
            </div>
          )}

          {error && (
            <div className="alert alert-error mb-4" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            <div className="field">
              <label className="field-label" htmlFor="reg-name">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                className="input"
                placeholder="Jane Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="reg-email">
                Email address
              </label>
              <input
                id="reg-email"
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
              <label className="field-label" htmlFor="reg-password">
                Password
              </label>
              <div className="input-with-icon">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="Min. 8 chars with letters & numbers"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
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

            <div className="field">
              <label className="field-label" htmlFor="reg-confirm">
                Confirm password
              </label>
              <div className="input-with-icon">
                <input
                  id="reg-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  className="input"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="input-icon-btn"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {confirmPassword && confirmPassword !== password && (
                <span className="field-error">Passwords do not match.</span>
              )}
            </div>

            <button type="submit" className="btn btn-primary btn-lg w-full mt-2" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={18} className="spin" /> Creating account...
                </>
              ) : (
                'Get Started'
              )}
            </button>
          </form>

          <p className="text-sm text-muted" style={{ marginTop: 22, textAlign: 'center' }}>
            Already have an account?{' '}
            <Link to="/login" className="font-semibold" style={{ color: 'var(--indigo-600)' }}>
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
