import { useState } from 'react';
import { Lock } from 'lucide-react';
import Field from './ui/Field';
import Notice from './ui/Notice';
import { api, session } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import './auth/AuthForm.scss';

const EMPTY = { currentPassword: '', newPassword: '', confirmPassword: '' };

// Change the password (current one known) or get a reset link by email (forgotten). Same form for every role.
export default function ChangePassword() {
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setNotice(null);
    setBusy(true);
    try {
      const data = await api('/auth/change-password', { method: 'POST', body: form });
      session.update({ accessToken: data.accessToken, refreshToken: data.refreshToken });
      setForm(EMPTY);
      setNotice({ tone: 'success', text: 'Password changed. You were logged out on your other devices.' });
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const emailLink = async () => {
    setNotice(null);
    setBusy(true);
    try {
      await api('/auth/forgot-password', { method: 'POST', body: { email: user.email }, auth: false });
      setNotice({ tone: 'success', text: `We sent a link to ${user.email}. Open it to choose a new password.` });
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  if (!user) return null;

  let help = 'Forgot your current password? We can email you a link to choose a new one.';
  if (!user.email) help = 'Forgot your current password? Your account has no email, so ask the BFOUNDATION.RW team to set a new one for you.';
  else if (!user.hasPassword) help = 'You sign in with Google or Facebook. To also log in with a password, we can email you a link to set one.';

  return (
    <div style={{ maxWidth: 520 }}>
      <Notice tone={notice?.tone}>{notice?.text}</Notice>

      {user.hasPassword && (
        <form className="auth-form" onSubmit={submit} noValidate>
          <Field id="pw-current" label="Current password" icon={Lock} error={errors.currentPassword}>
            <input id="pw-current" type="password" autoComplete="current-password" value={form.currentPassword} onChange={update('currentPassword')} />
          </Field>
          <div className="auth-form__row">
            <Field id="pw-new" label="New password" icon={Lock} error={errors.newPassword}>
              <input id="pw-new" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={form.newPassword} onChange={update('newPassword')} />
            </Field>
            <Field id="pw-confirm" label="Confirm" icon={Lock} error={errors.confirmPassword}>
              <input id="pw-confirm" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={update('confirmPassword')} />
            </Field>
          </div>
          <button type="submit" className="btn btn--gold" style={{ alignSelf: 'flex-start', padding: '10px 24px' }} disabled={busy}>
            Change password
          </button>
        </form>
      )}

      <p style={{ color: '#a8a49b', fontSize: '0.88rem', margin: '24px 0 10px' }}>{help}</p>
      {user.email && (
        <button type="button" className="btn btn--outline" style={{ padding: '10px 20px' }} onClick={emailLink} disabled={busy}>
          {user.hasPassword ? 'Email me a reset link' : 'Email me a link to set a password'}
        </button>
      )}
    </div>
  );
}
