import { Link, useParams } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import Notice from '../components/ui/Notice';
import useApi from '../hooks/useApi';
import { formatDateTime, formatRwf } from '../api/client';
import './ReceiptPage.scss';

const TYPE = { PAID: 'Paid votes', FREE: 'Free vote', BALANCE: 'Votes from balance' };
const METHOD = { MOBILE_MONEY: 'Mobile Money (MTN / Airtel)', CARD: 'Card', INTERNATIONAL: 'International' };

// Proof of a vote: /receipt/<purchase id or vote id>. Works without an account.
export default function ReceiptPage() {
  const { id } = useParams();
  const { data, error, loading, reload } = useApi(`/receipts/${id}`);
  const r = data?.receipt;

  const lines = r && [
    ['Receipt number', r.number],
    ['Date', formatDateTime(r.date)],
    ['Voted for', r.contestant ? r.contestant.displayName : '—'],
    r.contestant && r.contestant.displayName !== r.contestant.name && ['Full name', r.contestant.name],
    r.contestant && ['Category', r.contestant.category],
    ['Type', TYPE[r.type] ?? r.type],
    r.paymentMethod && ['Paid with', METHOD[r.paymentMethod] ?? r.paymentMethod],
    r.paymentPhone && ['Phone', r.paymentPhone],
    r.reference && ['Payment reference', r.reference],
  ].filter(Boolean);

  return (
    <section className="receipt section">
      <div className="receipt__inner">
        {error && (
          <>
            <Notice tone={error.code === 'RECEIPT_NOT_READY' ? 'info' : 'error'}>{error.message}</Notice>
            <button type="button" className="btn btn--outline" onClick={reload}>
              Check again
            </button>
          </>
        )}
        {loading && !r && !error && <p>Loading your receipt…</p>}

        {r && (
          <>
            <article className="receipt__paper">
              <header className="receipt__head">
                <div>
                  <p className="receipt__brand">BFOUNDATION.RW</p>
                  <p className="receipt__tagline">Recognizing Excellence. Empowering Potential.</p>
                </div>
                <h1>Vote receipt</h1>
              </header>

              <div className="receipt__totals">
                <div>
                  <span>Votes</span>
                  <strong>{r.votes.toLocaleString()}</strong>
                </div>
                <div>
                  <span>Amount paid</span>
                  <strong>{formatRwf(r.amount)}</strong>
                </div>
              </div>

              <dl className="receipt__lines">
                {lines.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>

              <p className="receipt__status">
                {r.creditedTo === 'CONTESTANT' && `✓ ${r.votes === 1 ? 'Vote' : 'Votes'} counted. Thank you for your support!`}
                {r.creditedTo === 'BALANCE' && '✓ Payment received. The votes were added to your vote balance.'}
                {r.creditedTo === 'REVIEW' && 'Payment received, but voting had closed. Contact us with this receipt number.'}
              </p>
              <p className="receipt__foot">bfoundation.rw · Keep this receipt as proof of your vote.</p>
            </article>

            <div className="receipt__actions">
              <button type="button" className="btn btn--gold" onClick={() => window.print()}>
                <Printer size={16} /> Print or save as PDF
              </button>
              <Link to="/vote" className="btn btn--outline">
                <ArrowLeft size={16} /> Back to voting
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
