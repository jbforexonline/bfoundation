import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Check, Loader2, Receipt } from 'lucide-react';
import Modal from './ui/Modal';
import Field from './ui/Field';
import Notice from './ui/Notice';
import { api, formatRwf } from '../api/client';
import { isRwandaMobileMoney } from '../api/payments';

const POLL_MS = 3000;
const GIVE_UP_MS = 3 * 60 * 1000;

// Pay for votes with Mobile Money. No account needed: the votes go straight to the contestant.
//   1. choose a pack and enter the MTN / Airtel number
//   2. approve the prompt on the phone
//   3. this dialog asks the backend every few seconds whether it was paid
// Signed-in fans' payments are linked to their account (so they can see them later); guests' are not.
export default function PayVoteModal({ contestant, testMode, onClose, onPaid }) {
  const [packages, setPackages] = useState([]);
  const [packageId, setPackageId] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [step, setStep] = useState('form'); // form | waiting | paid | failed | timeout
  const [purchase, setPurchase] = useState(null); // { id, votes, amount, instructions }
  const [busy, setBusy] = useState(false);
  const timer = useRef(null);
  const startedAt = useRef(0);

  useEffect(() => {
    api('/votes/packages', { auth: false })
      .then((d) => {
        setPackages(d.packages);
        setPackageId(d.packages[0]?.id ?? '');
      })
      .catch(() => setError('Could not load the vote packs. Please try again.'));
    return () => clearTimeout(timer.current);
  }, []);

  const poll = (id) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const { purchase: p } = await api(`/votes/pay/${id}`, { auth: false });
        if (p.status === 'PAID') {
          setStep('paid');
          onPaid?.(p);
          return;
        }
        if (p.status === 'FAILED' || p.status === 'CANCELLED') {
          setError(p.failureReason || 'The payment was not approved.');
          setStep('failed');
          return;
        }
      } catch {
        /* network blip: keep trying until the time limit */
      }
      if (Date.now() - startedAt.current > GIVE_UP_MS) setStep('timeout');
      else poll(id);
    }, POLL_MS);
  };

  const pay = async (e) => {
    e.preventDefault();
    const next = {};
    if (!packageId) next.packageId = 'Choose how many votes to buy.';
    if (!isRwandaMobileMoney(phone)) next.phone = 'Enter an MTN or Airtel Rwanda number (07X XXX XXXX).';
    setErrors(next);
    setError('');
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const d = await api('/votes/pay', { method: 'POST', body: { contestantId: contestant.id, packageId, phone } });
      setPurchase({ id: d.purchaseId, votes: d.votes, amount: d.amount, instructions: d.instructions });
      setStep('waiting');
      startedAt.current = Date.now();
      poll(d.purchaseId);
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const simulate = async (outcome) => {
    try {
      await api(`/votes/pay/${purchase.id}/simulate`, { method: 'POST', body: { outcome }, auth: false });
      poll(purchase.id);
    } catch (err) {
      setError(err.message);
    }
  };

  const name = contestant.displayName ?? contestant.name;
  const chosen = packages.find((p) => p.id === packageId);

  return (
    <Modal isOpen title={`Vote for ${name}`} onClose={onClose}>
      {step === 'form' && (
        <form className="auth-form" onSubmit={pay} noValidate>
          <p style={{ marginTop: 0 }}>
            Pay with Mobile Money. No account needed — your votes go straight to {name}.
          </p>
          <div role="radiogroup" aria-label="Vote pack" style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
            {packages.map((p) => (
              <label
                key={p.id}
                style={{
                  display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer', padding: '10px 12px',
                  border: `1px solid ${packageId === p.id ? '#f0a93a' : 'rgba(128,128,128,0.35)'}`, borderRadius: 8,
                }}
              >
                <input type="radio" name="pack" checked={packageId === p.id} onChange={() => setPackageId(p.id)} />
                <span>
                  <strong>{p.votes} vote{p.votes === 1 ? '' : 's'}</strong> — {formatRwf(p.priceRwf)}
                </span>
              </label>
            ))}
          </div>
          {errors.packageId && <span className="auth-form__error">{errors.packageId}</span>}
          <Field id="pv-phone" label="MTN / Airtel number" icon={Phone} error={errors.phone}>
            <input id="pv-phone" type="tel" placeholder="07X XXX XXXX" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Notice tone="error">{error}</Notice>
          <button type="submit" className="btn btn--gold auth-form__submit" disabled={busy || !packages.length}>
            {busy ? 'Starting payment…' : `Pay ${chosen ? formatRwf(chosen.priceRwf) : ''}`}
          </button>
          <p style={{ fontSize: '0.8rem', opacity: 0.75, marginBottom: 0 }}>
            Without an account you won&rsquo;t be able to look this vote up later, so save your receipt after paying. Log in first if you want to keep track of it.
          </p>
        </form>
      )}

      {step === 'waiting' && (
        <div role="status">
          <p style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Loader2 size={18} className="spin" /> Waiting for your payment of {formatRwf(purchase.amount)}…
          </p>
          <p>{purchase.instructions}</p>
          {testMode && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn--gold" onClick={() => simulate('success')}>Simulate success</button>
              <button type="button" className="btn btn--outline" onClick={() => simulate('failure')}>Simulate failure</button>
            </div>
          )}
          <Notice tone="error">{error}</Notice>
        </div>
      )}

      {step === 'paid' && (
        <div role="status">
          <p style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Check size={18} /> Thank you! {purchase.votes} vote{purchase.votes === 1 ? '' : 's'} added for {name}.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link to={`/receipt/${purchase.id}`} className="btn btn--gold">
              <Receipt size={16} /> Get receipt
            </Link>
            <button type="button" className="btn btn--outline" onClick={onClose}>Done</button>
          </div>
        </div>
      )}

      {step === 'failed' && (
        <div>
          <Notice tone="error">{error}</Notice>
          <button type="button" className="btn btn--gold" onClick={() => { setStep('form'); setError(''); }}>Try again</button>
        </div>
      )}

      {step === 'timeout' && (
        <div>
          <Notice tone="info">
            We have not received a confirmation yet. If you approved the payment, your votes are added automatically once
            it arrives. You do not need to pay again.
          </Notice>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link to={`/receipt/${purchase.id}`} className="btn btn--outline">
              <Receipt size={16} /> Check for my receipt
            </Link>
            <button type="button" className="btn btn--outline" onClick={onClose}>Close</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
