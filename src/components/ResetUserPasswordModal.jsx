import { useState } from 'react';
import { Lock, Mail, Phone, Shuffle } from 'lucide-react';
import Modal from './ui/Modal';
import Field from './ui/Field';
import Notice from './ui/Notice';
import { api } from '../api/client';
import './auth/AuthForm.scss';

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
const randomPassword = () => Array.from(crypto.getRandomValues(new Uint32Array(10)), (n) => CHARS[n % CHARS.length]).join('');

// Staff help for a forgotten password. `account`: { id, name, email, phone, role }
export default function ResetUserPasswordModal({ account, onClose, onDone }) {
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const needsPhone = !account.email && !account.phone;
  const [busy, setBusy] = useState(false);

  const send = async (body) => {
    setError('');
    setBusy(true);
    try {
      if (needsPhone) await api(`/admin/users/${account.id}`, { method: 'PATCH', body: { phone: phone.trim() } });
      const d = await api(`/admin/users/${account.id}/reset-password`, { method: 'POST', body });
      onDone(d._message);
    } catch (err) {
      setError(err.fieldErrors?.password ?? err.fieldErrors?.phone ?? err.message);
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (needsPhone && !phone.trim()) setError('Enter their phone number: they need it to log in.');
    else if (password.length < 8) setError('Use at least 8 characters.');
    else send({ password });
  };

  return (
    <Modal isOpen title={`Reset password: ${account.name}`} onClose={onClose}>
      <Notice tone="error">{error}</Notice>
      {account.email ? (
        <div style={{ marginBottom: 20 }}>
          <p style={{ marginBottom: 10 }}>Email {account.email} a link, and they choose a new password themselves.</p>
          <button type="button" className="btn btn--gold" disabled={busy} onClick={() => send({})}>
            <Mail size={15} /> Send reset link
          </button>
        </div>
      ) : (
        <Notice tone="info">
          {account.phone
            ? `This account has no email, so set a new password and give it to them. They log in with ${account.phone}.`
            : 'This account has no email or phone number, so they cannot log in yet. Enter their phone number and a password: they log in with both.'}
        </Notice>
      )}

      {account.role === 'ADMIN' ? (
        <p style={{ color: '#a8a49b', fontSize: '0.85rem' }}>Another administrator&rsquo;s password can only be reset by email.</p>
      ) : (
        <form className="auth-form" onSubmit={submit} noValidate>
          {needsPhone && (
            <Field id="reset-user-phone" label="Their phone number" icon={Phone}>
              <input id="reset-user-phone" type="tel" placeholder="07X XXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
          )}
          <Field id="reset-user-password" label={account.email ? 'Or set a new password now' : 'New password'} icon={Lock}>
            <input id="reset-user-password" type="text" autoComplete="off" placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn--outline" onClick={() => setPassword(randomPassword())}>
              <Shuffle size={15} /> Suggest one
            </button>
            <button type="submit" className="btn btn--outline" disabled={busy || !password}>
              Save new password
            </button>
          </div>
          <p style={{ color: '#a8a49b', fontSize: '0.8rem' }}>They are logged out everywhere. Copy the password before saving: it is not shown again.</p>
        </form>
      )}
    </Modal>
  );
}
