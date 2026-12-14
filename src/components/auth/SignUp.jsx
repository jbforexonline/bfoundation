import { useState } from 'react';
import { User, Mail, Phone, Lock, Eye, EyeOff, Facebook } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import Notice from '../ui/Notice';
import GoogleButton from './GoogleButton';
import './AuthForm.scss';

import CountrySelect from './CountrySelect';

const INITIAL_FORM = {
  fullName: '',
  email: '',
  phone: '',
  country: 'Rwanda',
  password: '',
  confirmPassword: '',
  agree: false,
};

export default function SignUp({ onSwitchMode, onClose, onSignedUp, onLoggedIn }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();

  const update = (field) => (e) => {
    const value = field === 'agree' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const validate = () => {
    const next = {};
    if (!form.fullName.trim()) next.fullName = 'Full name is required.';
    if (!form.email.trim()) next.email = 'Email is required.';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (!form.phone.trim()) next.phone = 'Phone number is required.';
    if (!form.password) next.password = 'Password is required.';
    else if (form.password.length < 8) next.password = 'Use at least 8 characters.';
    if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match.';
    if (!form.agree) next.agree = 'You must accept the terms to continue.';
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    setApiError('');
    if (Object.keys(next).length > 0) return;
    setLoading(true);
    try {
      // Creates a fan account (logged in straight away) and emails a verification link.
      // Invite link (?ref=CODE) saved by App.jsx: the friend who invited us gets bonus votes.
      let referralCode;
      try {
        referralCode = localStorage.getItem('bf_ref') || undefined;
      } catch {
        referralCode = undefined;
      }
      await register({ ...form, email: form.email.trim(), referralCode });
      try {
        localStorage.removeItem('bf_ref');
      } catch {
        /* ignore */
      }
      setSubmitted(true);
      const email = form.email.trim();
      setTimeout(() => onSignedUp?.(email), 900);
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h3 className="auth-form__title">Create your account</h3>
      <p className="auth-form__subtitle">
        Nominate talent, cast your votes, and follow the Hall of Fame.
      </p>

      {submitted && (
        <p className="auth-form__success" role="status">
          Account created! Check your email to verify your address.
        </p>
      )}

      <Notice tone="error">{apiError}</Notice>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-form__field">
          <label htmlFor="signup-name">Full name</label>
          <div className="auth-form__input-wrap">
            <User size={16} />
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder="Jean Claude Uwimana"
              value={form.fullName}
              onChange={update('fullName')}
            />
          </div>
          {errors.fullName && <span className="auth-form__error">{errors.fullName}</span>}
        </div>

        <div className="auth-form__field">
          <label htmlFor="signup-email">Email address</label>
          <div className="auth-form__input-wrap">
            <Mail size={16} />
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={update('email')}
            />
          </div>
          {errors.email && <span className="auth-form__error">{errors.email}</span>}
        </div>

        <div className="auth-form__row">
          <div className="auth-form__field">
            <label htmlFor="signup-phone">Phone number</label>
            <div className="auth-form__input-wrap">
              <Phone size={16} />
              <input
                id="signup-phone"
                type="tel"
                autoComplete="tel"
                placeholder="+250 7xx xxx xxx"
                value={form.phone}
                onChange={update('phone')}
              />
            </div>
            {errors.phone && <span className="auth-form__error">{errors.phone}</span>}
          </div>

          <div className="auth-form__field">
            <label htmlFor="signup-country">Country</label>
            <CountrySelect id="signup-country" value={form.country} onChange={(country) => setForm((prev) => ({ ...prev, country }))} />
          </div>
        </div>

        <div className="auth-form__row">
          <div className="auth-form__field">
            <label htmlFor="signup-password">Password</label>
            <div className="auth-form__input-wrap">
              <Lock size={16} />
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={form.password}
                onChange={update('password')}
              />
              <button
                type="button"
                className="auth-form__toggle-visibility"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && <span className="auth-form__error">{errors.password}</span>}
          </div>

          <div className="auth-form__field">
            <label htmlFor="signup-confirm">Confirm password</label>
            <div className="auth-form__input-wrap">
              <Lock size={16} />
              <input
                id="signup-confirm"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={update('confirmPassword')}
              />
              <button
                type="button"
                className="auth-form__toggle-visibility"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
              >
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.confirmPassword && (
              <span className="auth-form__error">{errors.confirmPassword}</span>
            )}
          </div>
        </div>

        <label className="auth-form__checkbox">
          <input type="checkbox" checked={form.agree} onChange={update('agree')} />
          I agree to the <a href="/terms" target="_blank" rel="noreferrer">Terms &amp; Conditions</a> and <a href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>
        </label>
        {errors.agree && <span className="auth-form__error">{errors.agree}</span>}

        <button type="submit" className="btn btn--gold auth-form__submit" disabled={loading}>
          {loading ? 'Creating account…' : 'Create Account'}
        </button>

        <div className="auth-form__divider">or continue with</div>

        <div className="auth-form__social-row">
          {/* Creates the account with the country chosen above; Google already confirmed the email. */}
          <GoogleButton
            role="fan"
            country={form.country}
            onSuccess={(user) => {
              setApiError('');
              setSubmitted(true);
              setTimeout(() => onLoggedIn?.(user), 700);
            }}
            onError={setApiError}
          />
          <button type="button" className="auth-form__social-btn">
            <Facebook size={16} />
            Facebook
          </button>
        </div>

        <p className="auth-form__switch">
          Already have an account?{' '}
          <button type="button" onClick={onSwitchMode}>Log in</button>
        </p>
      </form>
    </div>
  );
}
