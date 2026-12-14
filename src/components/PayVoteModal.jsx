import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Check, Loader2, Receipt, User, Mail, Vote } from 'lucide-react';
import Modal from './ui/Modal';
import Field from './ui/Field';
import Notice from './ui/Notice';
import { api, formatRwf } from '../api/client';
import { isRwandaMobileMoney, quoteVotes } from '../api/payments';
import { useAuth } from '../auth/AuthContext';

const POLL_MS = 3000;
const GIVE_UP_MS = 3 * 60 * 1000;

// Pay for votes with Mobile Money. No account needed: the votes go straight to the contestant.
//   1. choose a pack and enter the MTN / Airtel number
//   2. approve the prompt on the phone
//   3. this dialog asks the backend every few seconds whether it was paid
// Signed-in fans' payments are linked to their account (so they can see them later); guests' are not.
export default function PayVoteModal({ contestant, testMode, onClose, onPaid }) {
  const { user } = useAuth();
  const [packages, setPackages] = useState([]);
  const [unitPrice, setUnitPrice] = useState(2000);
  const [maxVotes, setMaxVotes] = useState(10000);
  const [votes, setVotes] = useState('10'); // any whole number, typed or picked from a pack
  const [phone, setPhone] = useState('');
  // Who is voting (shown to the contestant and on the emailed receipt). Signed-in fans are prefilled.
  const [voterName, setVoterName] = useState(user?.name ?? '');
  const [voterEmail, setVoterEmail] = useState(user?.email ?? '');
  const [voterPhone, setVoterPhone] = useState(user?.phone ?? '');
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
        if (d.unitPriceRwf) setUnitPrice(d.unitPriceRwf);
        if (d.maxVotes) setMaxVotes(d.maxVotes);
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
    if (!quote) next.votes = `Enter a whole number of votes from 1 to ${maxVotes.toLocaleString('en-US')}.`;
    if (voterName.trim().length < 2) next.voterName = 'Enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(voterEmail.trim())) next.voterEmail = 'Enter a valid email: your receipt is sent there.';
    if (voterPhone.trim() && !/^\+?[0-9\s\-()]{9,20}$/.test(voterPhone.trim())) next.voterPhone = 'Enter a valid phone number.';
    if (!isRwandaMobileMoney(phone)) next.phone = 'Enter an MTN or Airtel Rwanda number (07X XXX XXXX).';
    setErrors(next);
    setError('');
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const d = await api('/votes/pay', {
        method: 'POST',
        body: {
          ...(contestant.isEntry ? { entryId: contestant.id } : { contestantId: contestant.id }),
          votes: quote.votes,
          phone,
          voterName: voterName.trim(),
          voterEmail: voterEmail.trim(),
          voterPhone: voterPhone.trim() || undefined,
        },
      });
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
  const quote = quoteVotes(votes, packages, unitPrice, maxVotes);

  return (
    <Modal isOpen title={`Vote for ${name}`} onClose={onClose}>
      {step === 'form' && (
        <form className="auth-form" onSubmit={pay} noValidate>
          <p style={{ marginTop: 0 }}>
            Choose any number of votes and pay with Mobile Money. No account needed — your votes go straight to {name}.
          </p>
          <Field id="pv-votes" label="Number of votes" icon={Vote} error={errors.votes}>
            <input
              id="pv-votes"
              type="text"
              inputMode="numeric"
              placeholder="e.g. 100"
              value={votes}
              onChange={(e) => setVotes(e.target.value.replace(/[^\d]/g, ''))}
            />
          </Field>
          {packages.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              {packages.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`btn ${quote?.votes === p.votes ? 'btn--gold' : 'btn--outline'}`}
                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                  onClick={() => setVotes(String(p.votes))}
                >
                  {p.votes.toLocaleString('en-US')}
                </button>
              ))}
            </div>
          )}
          {quote && (
            <p style={{ margin: '0 0 12px' }}>
              <strong>{quote.votes.toLocaleString('en-US')} vote{quote.votes === 1 ? '' : 's'}</strong> = {formatRwf(quote.priceRwf)}
            </p>
          )}

          <Field id="pv-name" label="Your name" icon={User} error={errors.voterName}>
            <input id="pv-name" type="text" autoComplete="name" value={voterName} onChange={(e) => setVoterName(e.target.value)} />
          </Field>
          <Field id="pv-email" label="Your email (we send your receipt here)" icon={Mail} error={errors.voterEmail}>
            <input id="pv-email" type="email" autoComplete="email" value={voterEmail} onChange={(e) => setVoterEmail(e.target.value)} />
          </Field>
          <Field id="pv-vphone" label="Your phone number (optional)" icon={Phone} error={errors.voterPhone}>
            <input id="pv-vphone" type="tel" autoComplete="tel" value={voterPhone} onChange={(e) => setVoterPhone(e.target.value)} />
          </Field>
          <Field id="pv-phone" label="MTN / Airtel number to pay from" icon={Phone} error={errors.phone}>
            <input id="pv-phone" type="tel" placeholder="07X XXX XXXX" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Notice tone="error">{error}</Notice>
          <button type="submit" className="btn btn--gold auth-form__submit" disabled={busy}>
            {busy ? 'Starting payment…' : `Pay ${quote ? formatRwf(quote.priceRwf) : ''}`}
          </button>
          <p style={{ fontSize: '0.8rem', opacity: 0.75, marginBottom: 0 }}>
            Your receipt is emailed to you once the payment is confirmed. {name} can see your name and contact details.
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
          <p>Your receipt was sent to {voterEmail.trim()}.</p>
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
