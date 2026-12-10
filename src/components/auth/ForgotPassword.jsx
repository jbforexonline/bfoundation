import { useState } from 'react';
import { Mail, ArrowLeft } from 'lucide-react';
import { api } from '../../api/client';
import './AuthForm.scss';

export default function ForgotPassword({ onBackToLogin }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Enter the email or phone number on your account.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim()) && !/^\+?[0-9\s\-()]{9,20}$/.test(email.trim())) {
      setError('Enter a valid email address or phone number.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      // Always answers the same way whether or not the account exists (privacy).
      await api('/auth/forgot-password', { method: 'POST', body: { email: email.trim() }, auth: false });
      setSent(true);
    } catch (err) {
      setError(err.fieldErrors?.email ?? err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h3 className="auth-form__title">Reset your password</h3>
      <p className="auth-form__subtitle">
        Enter the email or phone number on your account and we&rsquo;ll email you a reset link.
      </p>

      {sent ? (
        <div>
          <p className="auth-form__success" role="status">
            If an account exists for <strong>{email}</strong>, a reset link is on its way to its email address.
          </p>
          <p className="auth-form__subtitle">
            No email on your account? <a href="/contact">Contact us</a> and our team will reset your password.
          </p>
          <button type="button" className="auth-form__switch-btn" onClick={onBackToLogin}>
            <ArrowLeft size={15} />
            Back to log in
          </button>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-form__field">
            <label htmlFor="forgot-email">Email or phone number</label>
            <div className="auth-form__input-wrap">
              <Mail size={16} />
              <input
                id="forgot-email"
                type="text"
                autoComplete="username"
                placeholder="you@example.com or 07X XXX XXXX"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {error && <span className="auth-form__error">{error}</span>}
          </div>

          <button type="submit" className="btn btn--gold auth-form__submit" disabled={loading}>
            {loading ? 'Sending…' : 'Send Reset Link'}
          </button>

          <p className="auth-form__switch">
            Remembered it?{' '}
            <button type="button" onClick={onBackToLogin}>Back to log in</button>
          </p>
        </form>
      )}
    </div>
  );
}
