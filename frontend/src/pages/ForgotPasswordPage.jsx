import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { useAuth } from '../context/AuthContext';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const { resetPassword } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(err.message || 'Could not send password reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--gradient-hero)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div className="auth-card">
        <Link to="/" className="mb-4" style={{ display: 'inline-block' }}>
          <Logo size="sm" />
        </Link>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Reset your password</h1>
        <p className="text-sm text-muted" style={{ marginTop: 6, marginBottom: 20 }}>
          Enter your registered email address and we’ll send you a Firebase password reset link.
        </p>

        {sent ? (
          <div className="alert alert-success" style={{ flexDirection: 'column', gap: 10 }}>
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 size={18} /> Reset link sent
            </div>
            <p className="text-sm">
              If an account exists for <strong>{email}</strong>, a password reset link has been sent.
              Please check your inbox and spam folder.
            </p>
            <Link to="/login" className="btn btn-primary btn-sm mt-2" style={{ alignSelf: 'flex-start' }}>
              Return to Login
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="alert alert-error mb-4" role="alert">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="field">
                <label className="field-label" htmlFor="reset-email">
                  Email address
                </label>
                <input
                  id="reset-email"
                  type="email"
                  className="input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary btn-lg w-full" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 size={18} className="spin" /> Sending link...
                  </>
                ) : (
                  'Send Reset Link'
                )}
              </button>
            </form>
          </>
        )}

        <Link
          to="/login"
          className="flex items-center gap-1 text-sm text-muted mt-6"
          style={{ justifyContent: 'center' }}
        >
          <ArrowLeft size={15} /> Back to login
        </Link>
      </div>
    </div>
  );
}
