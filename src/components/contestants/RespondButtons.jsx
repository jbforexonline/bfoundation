import { useState } from 'react';
import { Check, X, User, Mail, Phone, FileText } from 'lucide-react';
import Modal from '../ui/Modal';
import Notice from '../ui/Notice';
import PhotoField from '../ui/PhotoField';
import { api } from '../../api/client';
import '../auth/AuthForm.scss';
import './RespondButtons.scss';

const EMPTY = { fullName: '', email: '', phone: '', photoUrl: '', reason: '' };

// "Accept" / "Reject" under a contestant's photo. The contestant opens the form to answer the
// invitation to compete; the answer goes to the BFOUNDATION team (Admin → Responses).
export default function RespondButtons({ contestant, endpoint }) {
  const [decision, setDecision] = useState(null); // null | 'ACCEPT' | 'REJECT'
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [done, setDone] = useState('');
  const [sending, setSending] = useState(false);
  const accepting = decision === 'ACCEPT';
  const name = contestant.displayName ?? contestant.name;

  const open = (d) => {
    setDecision(d);
    setErrors({});
    setApiError('');
    setDone('');
  };
  const close = () => {
    setDecision(null);
    if (done) setForm(EMPTY);
  };
  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const validate = () => {
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Your name is required.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!/^\+?[0-9\s\-()]{9,20}$/.test(form.phone.trim())) next.phone = 'Enter a valid phone number.';
    if (!form.photoUrl) next.photoUrl = 'Upload your photo.';
    if (form.reason.trim().length < 10) next.reason = 'Tell us your reason (at least 10 characters).';
    return next;
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    setApiError('');
    if (Object.keys(next).length) return;
    setSending(true);
    try {
      const d = await api(endpoint ?? `/contestants/${contestant.id}/respond`, {
        method: 'POST',
        auth: false,
        body: { ...form, fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim(), decision },
      });
      setDone(d._message);
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setApiError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <p className="auth-form__error" role="alert" style={{ marginBottom: 10, fontWeight: 600 }}>
        Warning: if you are not {name}, your email and account will be banned from BFOUNDATION.
      </p>
      <div className="respond-buttons" role="group" aria-label={`Answer for ${name}`}>
        <button type="button" className="respond-buttons__accept" onClick={() => open('ACCEPT')}>
          <Check size={13} /> Accept
        </button>
        <button type="button" className="respond-buttons__reject" onClick={() => open('REJECT')}>
          <X size={13} /> Reject
        </button>
      </div>

      <Modal isOpen={Boolean(decision)} title={accepting ? 'Accept the competition request' : 'Reject the competition request'} onClose={close}>
        {done ? (
          <>
            <p className="auth-form__success" role="status">{done}</p>
            <button type="button" className="btn btn--gold auth-form__submit" onClick={close}>Close</button>
          </>
        ) : (
          <form className="auth-form" onSubmit={submit} noValidate>
            <p style={{ fontSize: '0.88rem', color: '#a8a49b' }}>
              For <strong style={{ color: '#fff' }}>{name}</strong> ({contestant.category?.name}). Fill in your details to {accepting ? 'accept' : 'reject'} the request to compete.
            </p>
            <Notice tone="error">
              Warning: if you are not {name}, your email and account will be banned from BFOUNDATION.
            </Notice>
            <Notice tone="error">{apiError}</Notice>

            <div className="auth-form__field">
              <label htmlFor={`resp-name-${contestant.id}`}>Full name</label>
              <div className="auth-form__input-wrap">
                <User size={16} />
                <input id={`resp-name-${contestant.id}`} type="text" autoComplete="name" value={form.fullName} onChange={update('fullName')} />
              </div>
              {errors.fullName && <span className="auth-form__error">{errors.fullName}</span>}
            </div>

            <div className="auth-form__row">
              <div className="auth-form__field">
                <label htmlFor={`resp-email-${contestant.id}`}>Email</label>
                <div className="auth-form__input-wrap">
                  <Mail size={16} />
                  <input id={`resp-email-${contestant.id}`} type="email" autoComplete="email" value={form.email} onChange={update('email')} />
                </div>
                {errors.email && <span className="auth-form__error">{errors.email}</span>}
              </div>
              <div className="auth-form__field">
                <label htmlFor={`resp-phone-${contestant.id}`}>Phone</label>
                <div className="auth-form__input-wrap">
                  <Phone size={16} />
                  <input id={`resp-phone-${contestant.id}`} type="tel" autoComplete="tel" placeholder="+250 7xx xxx xxx" value={form.phone} onChange={update('phone')} />
                </div>
                {errors.phone && <span className="auth-form__error">{errors.phone}</span>}
              </div>
            </div>

            <PhotoField
              id={`resp-photo-${contestant.id}`}
              label="Your photo"
              required
              url={form.photoUrl}
              onChange={(photoUrl) => setForm((prev) => ({ ...prev, photoUrl }))}
              error={errors.photoUrl}
            />

            <div className="auth-form__field">
              <label htmlFor={`resp-reason-${contestant.id}`}>Reason to {accepting ? 'accept' : 'reject'}</label>
              <div className="auth-form__input-wrap respond-buttons__textarea">
                <FileText size={16} />
                <textarea
                  id={`resp-reason-${contestant.id}`}
                  rows={4}
                  placeholder={accepting ? 'Why do you want to compete?' : 'Why are you declining?'}
                  value={form.reason}
                  onChange={update('reason')}
                />
              </div>
              {errors.reason && <span className="auth-form__error">{errors.reason}</span>}
            </div>

            <button type="submit" className="btn btn--gold auth-form__submit" disabled={sending}>
              {sending ? 'Sending…' : accepting ? 'Confirm acceptance' : 'Confirm rejection'}
            </button>
          </form>
        )}
      </Modal>
    </>
  );
}
