import { useCallback, useEffect, useState } from 'react';
import { Vote, TrendingUp, Award, Calendar, Plus, User, FileText } from 'lucide-react';
import StatCard from '../../components/ui/StatCard';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import Field from '../../components/ui/Field';
import Notice from '../../components/ui/Notice';
import useApi, { useApiAll } from '../../hooks/useApi';
import { api, formatDateTime } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import '../../components/dashboard/DashboardPage.scss';
import '../../components/auth/AuthForm.scss';

const EMPTY_FORM = { contestantId: '', action: 'ADD', votes: '', reason: '', details: '' };
const ACTIONS = [
  ['ADD', 'Add votes'],
  ['REMOVE', 'Remove votes'],
  ['SET', 'Set the total'],
];
const REASONS = {
  ADD: ['Offline votes (event or paper)', 'Payment received but votes not added', 'Correcting a mistake', 'Other'],
  REMOVE: ['Fake or duplicate votes', 'Payment refunded or reversed', 'Breaking the competition rules', 'Votes given to the wrong contestant', 'Correcting a mistake', 'Other'],
  SET: ['Correcting a mistake', 'Recount of the votes', 'Starting a new round', 'Other'],
};

function timeAgo(date) {
  if (!date) return '—';
  const mins = Math.round((Date.now() - new Date(date).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

export default function AdminVotesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [onlyManual, setOnlyManual] = useState(false);
  const votes = useApiAll('/admin/votes', { limit: 100, source: onlyManual ? 'ADJUSTMENT' : undefined });
  const stats = useApi('/admin/votes/stats');
  const [contestants, setContestants] = useState([]);
  const [isModalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState(null);

  // The API returns at most 100 per page, so read every page.
  const loadContestants = useCallback(async () => {
    const all = [];
    for (let page = 1, pages = 1; page <= pages; page += 1) {
      const d = await api('/admin/contestants', { query: { limit: 100, sort: 'name', page } });
      all.push(...d.contestants);
      pages = d.pagination.totalPages;
    }
    setContestants(all);
  }, []);
  useEffect(() => {
    if (isAdmin) loadContestants().catch((err) => setNotice({ tone: 'error', text: err.message }));
  }, [isAdmin, loadContestants]);

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  // Manual correction (e.g. offline ballots, removing fraudulent votes). Positive or negative, always audited.
  const handleAdd = async (e) => {
    e.preventDefault();
    setErrors({});
    setFormError('');
    if (!form.reason || (form.reason === 'Other' && form.details.trim().length < 5)) {
      setErrors(form.reason ? { details: 'Explain the reason.' } : { reason: 'Choose a reason.' });
      return;
    }
    const details = form.details.trim();
    let reason = details ? `${form.reason}: ${details}` : form.reason;
    if (form.reason === 'Other') reason = details;
    const body = { contestantId: form.contestantId, action: form.action, votes: form.votes, reason };
    try {
      const res = await api('/admin/votes/adjustments', { method: 'POST', body });
      setModalOpen(false);
      setForm(EMPTY_FORM);
      setNotice({ tone: 'success', text: `Recorded. ${res.contestant.name} now has ${res.contestant.voteCount.toLocaleString()} votes.` });
      votes.reload();
      stats.reload();
      loadContestants().catch(() => {});
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setFormError(err.message);
    }
  };

  const rows = (votes.data?.votes ?? []).map((v) => ({
    id: v.id,
    date: formatDateTime(v.createdAt),
    contestant: v.contestant?.name ?? '—',
    category: v.category.name,
    votes: v.votes,
    channel: v.channel,
    by: v.voter?.name ?? v.createdBy?.name ?? '—',
    reason: v.reason ?? '',
  }));
  const s = stats.data;
  const change = s?.monthOverMonthChange;

  return (
    <div className="dash-page">
      <div className="dash-page__header">
        <div>
          <h1 className="dash-page__title">Votes</h1>
          <p className="dash-page__subtitle">Every vote cast across the platform. Exact numbers are visible to staff only.</p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn--gold" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Add / Remove Votes
          </button>
        )}
      </div>

      <Notice tone={notice?.tone}>{notice?.text}</Notice>
      <Notice tone="error">{votes.error?.message}</Notice>

      <div className="dash-page__stats" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <StatCard icon={Vote} label="Votes Today" value={s?.votesToday?.toLocaleString() ?? '—'} />
        <StatCard
          icon={TrendingUp}
          label="Votes This Month"
          value={s?.votesThisMonth?.toLocaleString() ?? '—'}
          sub={change === null || change === undefined ? undefined : `${change >= 0 ? '+' : ''}${change}% vs last month`}
        />
        <StatCard icon={Award} label="Leading Contestant" value={s?.leadingContestant?.name ?? '—'} />
        <StatCard icon={Calendar} label="Last Vote" value={timeAgo(s?.lastVoteAt)} />
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        {[
          [false, 'All votes'],
          [true, 'Manual changes'],
        ].map(([v, l]) => (
          <button key={l} type="button" className={`btn ${onlyManual === v ? 'btn--gold' : 'btn--outline'}`} style={{ padding: '6px 12px', fontSize: '0.78rem' }} onClick={() => setOnlyManual(v)}>
            {l}
          </button>
        ))}
      </div>

      <DataTable
        filterKeys={['category','channel']}
        emptyLabel={votes.loading ? 'Loading…' : 'No votes yet.'}
        columns={[
          { key: 'date', label: 'Date & Time' },
          { key: 'contestant', label: 'Contestant' },
          { key: 'category', label: 'Category' },
          { key: 'votes', label: 'Votes' },
          { key: 'channel', label: 'Channel' },
          { key: 'by', label: 'Voter / Admin' },
          { key: 'reason', label: 'Reason' },
        ]}
        rows={rows}
      />

      <Modal isOpen={isModalOpen} title="Add or remove votes" onClose={() => setModalOpen(false)}>
        <Notice tone="error">{formError}</Notice>
        <form className="auth-form" onSubmit={handleAdd} noValidate>
          <Field id="vote-contestant" label="Contestant" icon={User} error={errors.contestantId} select>
            <select id="vote-contestant" value={form.contestantId} onChange={update('contestantId')}>
              <option value="">Choose a contestant…</option>
              {contestants.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.category.name} ({c.voteCount.toLocaleString()} votes)
                </option>
              ))}
            </select>
          </Field>
          <div role="radiogroup" aria-label="What to do" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {ACTIONS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={form.action === value}
                className={`btn ${form.action === value ? 'btn--gold' : 'btn--outline'}`}
                style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                onClick={() => setForm((prev) => ({ ...prev, action: value, reason: '' }))}
              >
                {label}
              </button>
            ))}
          </div>
          <Field id="vote-count" label={form.action === 'SET' ? 'New total' : 'How many votes'} icon={Vote} error={errors.votes}>
            <input id="vote-count" type="number" min="0" placeholder="e.g. 10" value={form.votes} onChange={update('votes')} />
          </Field>
          <Field id="vote-reason" label="Reason" icon={FileText} error={errors.reason} select>
            <select id="vote-reason" value={form.reason} onChange={update('reason')}>
              <option value="">Choose a reason…</option>
              {REASONS[form.action].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </Field>
          <Field id="vote-details" label={form.reason === 'Other' ? 'Explain the reason' : 'More details (optional)'} icon={FileText} error={errors.details}>
            <input id="vote-details" type="text" maxLength={400} placeholder="e.g. Ballots from the Kigali gala" value={form.details} onChange={update('details')} />
          </Field>
          <button type="submit" className="btn btn--gold auth-form__submit">
            {ACTIONS.find(([v]) => v === form.action)[1]}
          </button>
        </form>
      </Modal>
    </div>
  );
}
