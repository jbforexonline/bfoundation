import { useEffect, useState } from 'react';
import { Plus, Crown, Gift, Pencil, Trash2, Eye, EyeOff, CalendarDays, FileText, Flag, Search, X } from 'lucide-react';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Field from '../../components/ui/Field';
import Notice from '../../components/ui/Notice';
import useApi from '../../hooks/useApi';
import { api, formatDateTime } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import '../../components/dashboard/DashboardPage.scss';
import '../../components/auth/AuthForm.scss';

const STATE = {
  LIVE: ['Live', 'success'],
  SCHEDULED: ['Scheduled', 'warning'],
  ENDED: ['Ended', 'neutral'],
  HIDDEN: ['Hidden', 'danger'],
  DRAFT: ['Add contestants', 'warning'],
};
const MAX_CONTESTANTS = 10;
const small = { padding: '6px 12px', fontSize: '0.78rem' };
const EMPTY = { title: 'Ultimate Fan Challenge', ribbon: '', contestants: [], prize: '', prizeNote: '', startsAt: '', endsAt: '', isActive: true };

// The date fields are in Kigali time (UTC+2), whatever the computer is set to.
const toLocal = (iso) => (iso ? new Date(new Date(iso).getTime() + 2 * 3600 * 1000).toISOString().slice(0, 16) : '');
const toIso = (local) => (local ? new Date(`${local}:00+02:00`).toISOString() : null);

const toForm = (c) => ({
  title: c.title,
  ribbon: c.ribbon ?? '',
  contestants: c.contestants,
  prize: c.prize ?? '',
  prizeNote: c.prizeNote ?? '',
  startsAt: toLocal(c.startsAt),
  endsAt: toLocal(c.endsAt),
  isActive: c.isActive,
});

function ContestantPicker({ chosen, onChange, error }) {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState([]);
  const text = query.trim();

  useEffect(() => {
    if (text.length < 2) {
      setFound([]);
      return undefined;
    }
    let stale = false;
    const timer = setTimeout(() => {
      api('/contestants', { query: { search: text, limit: 12 } })
        .then((d) => !stale && setFound(d.contestants))
        .catch(() => !stale && setFound([]));
    }, 300);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [text]);

  const add = (c) => {
    onChange([...chosen, { id: c.id, name: c.displayName ?? c.name, category: c.category?.name }]);
    setQuery('');
  };
  const options = found.filter((c) => !chosen.some((x) => x.id === c.id));

  return (
    <div>
      <Field id="fc-search" label={`Contestants in the battle (${chosen.length})`} icon={Search} error={error}>
        <input
          id="fc-search"
          type="text"
          autoComplete="off"
          placeholder="Type a name to add a contestant…"
          value={query}
          disabled={chosen.length >= MAX_CONTESTANTS}
          onChange={(e) => setQuery(e.target.value)}
        />
      </Field>
      {text.length >= 2 && (
        <div style={{ display: 'grid', gap: 4, maxHeight: 180, overflowY: 'auto', marginTop: 6 }}>
          {options.map((c) => (
            <button key={c.id} type="button" className="btn btn--outline" style={{ ...small, justifyContent: 'flex-start' }} onClick={() => add(c)}>
              <Plus size={13} /> {c.displayName ?? c.name} · {c.category?.name}
            </button>
          ))}
          {!options.length && <span style={{ fontSize: '0.8rem', color: '#a8a49b' }}>No other contestant with this name.</span>}
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
        {chosen.map((c) => (
          <button
            key={c.id}
            type="button"
            className="btn btn--outline"
            style={small}
            aria-label={`Remove ${c.name}`}
            onClick={() => onChange(chosen.filter((x) => x.id !== c.id))}
          >
            {c.name} <X size={13} />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function AdminFanChallengePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const { data, error, loading, reload } = useApi('/admin/fan-challenges');
  const [editing, setEditing] = useState(null); // null | 'new' | challenge
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  const open = (challenge) => {
    setEditing(challenge ?? 'new');
    setForm(challenge ? toForm(challenge) : EMPTY);
    setErrors({});
    setFormError('');
  };

  const run = async (fn) => {
    setNotice(null);
    try {
      const d = await fn();
      setNotice({ tone: 'success', text: d._message });
      reload();
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    }
  };
  const patch = (c, body) => run(() => api(`/admin/fan-challenges/${c.id}`, { method: 'PATCH', body }));

  const save = async (e) => {
    e.preventDefault();
    const missing = {};
    if (form.contestants.length < 2) missing.contestantIds = 'Choose at least two contestants.';
    if (!form.endsAt) missing.endsAt = 'Choose when the battle ends.';
    setErrors(missing);
    setFormError('');
    if (Object.keys(missing).length) return;

    setSaving(true);
    const { contestants, ...rest } = form;
    const body = { ...rest, contestantIds: contestants.map((c) => c.id) };
    // leave untouched dates alone: the form has no seconds
    if (editing !== 'new' && form.startsAt === toLocal(editing.startsAt)) delete body.startsAt;
    else body.startsAt = toIso(form.startsAt);
    if (editing !== 'new' && form.endsAt === toLocal(editing.endsAt)) delete body.endsAt;
    else body.endsAt = toIso(form.endsAt);
    try {
      const d =
        editing === 'new'
          ? await api('/admin/fan-challenges', { method: 'POST', body })
          : await api(`/admin/fan-challenges/${editing.id}`, { method: 'PATCH', body });
      setNotice({ tone: 'success', text: d._message });
      setEditing(null);
      reload();
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Battle',
      render: ({ raw }) => (
        <span>
          {raw.title}
          {raw.ribbon && <span style={{ color: '#a8a49b' }}> · {raw.ribbon}</span>}
        </span>
      ),
    },
    {
      key: 'contestants',
      label: 'Contestants and votes',
      render: ({ raw }) =>
        raw.contestants.length
          ? [...raw.contestants]
              .sort((a, b) => a.place - b.place)
              .map((c) => (
                <div key={c.id}>
                  {c.place}. {c.name}: <strong>{c.votes.toLocaleString()}</strong> ({c.percent}%)
                </div>
              ))
          : '—',
    },
    { key: 'prize', label: 'Prize', render: ({ raw }) => raw.prize ?? '—' },
    {
      key: 'dates',
      label: 'Dates',
      render: ({ raw }) => `${raw.startsAt ? formatDateTime(raw.startsAt) : 'Now'} – ${raw.endsAt ? formatDateTime(raw.endsAt) : 'no end'}`,
    },
    {
      key: 'state',
      label: 'Status',
      render: ({ raw }) => (
        <span>
          <Badge tone={STATE[raw.state][1]}>{STATE[raw.state][0]}</Badge>
          {raw.state === 'ENDED' && (
            <div style={{ marginTop: 4 }}>
              {raw.winners.length ? `${raw.winners.length > 1 ? 'Draw' : 'Winner'}: ${raw.winners.join(', ')}` : 'No votes'}
            </div>
          )}
        </span>
      ),
    },
  ];
  if (isAdmin) {
    columns.push({
      key: 'actions',
      label: 'Actions',
      render: ({ raw }) => (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {raw.state === 'LIVE' && (
            <button
              type="button"
              className="btn btn--outline"
              style={small}
              onClick={() => window.confirm(`End “${raw.title}” now and declare the winner?`) && patch(raw, { endsAt: new Date().toISOString() })}
            >
              <Flag size={14} /> End now
            </button>
          )}
          {raw.state !== 'DRAFT' && (
            <button type="button" className="btn btn--outline" style={small} onClick={() => patch(raw, { isActive: !raw.isActive })}>
              {raw.isActive ? <EyeOff size={14} /> : <Eye size={14} />} {raw.isActive ? 'Hide' : 'Show'}
            </button>
          )}
          <button type="button" className="btn btn--outline" style={small} aria-label="Edit" title="Edit" onClick={() => open(raw)}>
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className="btn btn--outline"
            style={small}
            aria-label="Delete"
            title="Delete"
            onClick={() => window.confirm(`Delete “${raw.title}”?`) && run(() => api(`/admin/fan-challenges/${raw.id}`, { method: 'DELETE' }))}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    });
  }

  return (
    <div className="dash-page">
      <div className="dash-page__header">
        <div>
          <h1 className="dash-page__title">Ultimate Fan Challenge</h1>
          <p className="dash-page__subtitle">
            Put contestants against each other. Every vote they receive between the start and the end counts, and the most votes wins.
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn--gold" onClick={() => open(null)}>
            <Plus size={16} /> New battle
          </button>
        )}
      </div>

      <Notice tone={notice?.tone}>{notice?.text}</Notice>
      <Notice tone="error">{error?.message}</Notice>

      <DataTable
        searchable={false}
        emptyLabel={loading ? 'Loading…' : 'No battles yet.'}
        columns={columns}
        rows={(data?.challenges ?? []).map((c) => ({ id: c.id, raw: c }))}
      />

      <Modal isOpen={Boolean(editing)} title={editing === 'new' ? 'New battle' : 'Edit battle'} onClose={() => setEditing(null)}>
        <form className="auth-form" onSubmit={save} noValidate>
          <Notice tone="error">{formError}</Notice>
          <div className="auth-form__row">
            <Field id="fc-title" label="Title" icon={Crown} error={errors.title}>
              <input id="fc-title" type="text" value={form.title} onChange={update('title')} />
            </Field>
            <Field id="fc-ribbon" label="Ribbon (optional)" icon={FileText} error={errors.ribbon}>
              <input id="fc-ribbon" type="text" placeholder="e.g. 6 Months Battle" value={form.ribbon} onChange={update('ribbon')} />
            </Field>
          </div>
          <ContestantPicker
            chosen={form.contestants}
            onChange={(contestants) => setForm((prev) => ({ ...prev, contestants }))}
            error={errors.contestantIds}
          />
          <Field id="fc-start" label="Starts (empty = now)" icon={CalendarDays} error={errors.startsAt}>
            <input id="fc-start" type="datetime-local" style={{ colorScheme: 'dark' }} value={form.startsAt} onChange={update('startsAt')} />
          </Field>
          <Field id="fc-end" label="Ends" icon={CalendarDays} error={errors.endsAt}>
            <input id="fc-end" type="datetime-local" style={{ colorScheme: 'dark' }} value={form.endsAt} onChange={update('endsAt')} />
          </Field>
          <div className="auth-form__row">
            <Field id="fc-prize" label="Grand prize (optional)" icon={Gift} error={errors.prize}>
              <input id="fc-prize" type="text" placeholder="e.g. 5,000,000 RWF" value={form.prize} onChange={update('prize')} />
            </Field>
            <Field id="fc-note" label="Note under the prize (optional)" icon={FileText} error={errors.prizeNote}>
              <input id="fc-note" type="text" value={form.prizeNote} onChange={update('prizeNote')} />
            </Field>
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: '0.88rem' }}>
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))} />
            Show on the home page
          </label>
          <button type="submit" className="btn btn--gold auth-form__submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
