import { useState } from 'react';
import { Plus, Crown, Users, Gift, Pencil, Trash2, Upload, Eye, EyeOff, CalendarDays, Link2, FileText } from 'lucide-react';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Field from '../../components/ui/Field';
import Notice from '../../components/ui/Notice';
import useApi from '../../hooks/useApi';
import { api, formatDate, titleCase } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import '../../components/dashboard/DashboardPage.scss';
import '../../components/auth/AuthForm.scss';

const TONE = { LIVE: 'success', SCHEDULED: 'warning', ENDED: 'neutral', HIDDEN: 'danger' };
const small = { padding: '6px 12px', fontSize: '0.78rem' };
const EMPTY = {
  title: 'Ultimate Fan Challenge',
  ribbon: '',
  teamAName: '',
  teamBName: '',
  prize: '',
  prizeNote: '',
  buttonLabel: 'Explore Challenges',
  buttonLink: '/events',
  startsAt: '',
  endsAt: '',
  isActive: true,
};

// The date fields are Kigali days: a challenge starts at 00:00 and ends at 23:59 on the chosen day.
const toDay = (iso) => (iso ? new Date(new Date(iso).getTime() + 2 * 3600 * 1000).toISOString().slice(0, 10) : '');
const toForm = (c) => ({
  title: c.title,
  ribbon: c.ribbon ?? '',
  teamAName: c.teamA.name,
  teamBName: c.teamB.name,
  prize: c.prize ?? '',
  prizeNote: c.prizeNote ?? '',
  buttonLabel: c.buttonLabel ?? '',
  buttonLink: c.buttonLink ?? '',
  startsAt: toDay(c.startsAt),
  endsAt: toDay(c.endsAt),
  isActive: c.isActive,
});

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

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError('');
    const body = {
      ...form,
      startsAt: form.startsAt ? `${form.startsAt}T00:00:00+02:00` : null,
      endsAt: form.endsAt ? `${form.endsAt}T23:59:59+02:00` : null,
    };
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

  const uploadLogo = (challenge, team) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/png,image/jpeg,image/webp' });
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const formData = new FormData();
      formData.append('logo', file);
      run(() => api(`/admin/fan-challenges/${challenge.id}/logo/${team}`, { method: 'POST', form: formData }));
    };
    input.click();
  };

  const side = (c, key) => {
    const team = key === 'a' ? c.teamA : c.teamB;
    return (
      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {team.logo && <img src={team.logo} alt="" style={{ width: 30, height: 30, borderRadius: 6, objectFit: 'cover' }} />}
        {team.name}
        {isAdmin && (
          <button type="button" className="btn btn--outline" style={{ padding: '4px 8px' }} aria-label={`Upload logo for ${team.name}`} title="Upload logo" onClick={() => uploadLogo(c, key)}>
            <Upload size={13} />
          </button>
        )}
      </span>
    );
  };

  const dates = (c) => (c.startsAt || c.endsAt ? `${c.startsAt ? formatDate(c.startsAt) : 'Now'} – ${c.endsAt ? formatDate(c.endsAt) : 'no end'}` : 'Always');

  const columns = [
    {
      key: 'title',
      label: 'Challenge',
      render: ({ raw }) => (
        <span>
          {raw.title}
          {raw.ribbon && <span style={{ color: '#a8a49b' }}> · {raw.ribbon}</span>}
        </span>
      ),
    },
    { key: 'a', label: 'Side 1', render: ({ raw }) => side(raw, 'a') },
    { key: 'b', label: 'Side 2', render: ({ raw }) => side(raw, 'b') },
    { key: 'prize', label: 'Prize', render: ({ raw }) => raw.prize ?? '—' },
    { key: 'dates', label: 'Dates', render: ({ raw }) => dates(raw) },
    { key: 'state', label: 'Status', render: ({ raw }) => <Badge tone={TONE[raw.state]}>{titleCase(raw.state)}</Badge> },
  ];
  if (isAdmin) {
    columns.push({
      key: 'actions',
      label: 'Actions',
      render: ({ raw }) => (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn--outline"
            style={small}
            onClick={() => run(() => api(`/admin/fan-challenges/${raw.id}`, { method: 'PATCH', body: { isActive: !raw.isActive } }))}
          >
            {raw.isActive ? <EyeOff size={14} /> : <Eye size={14} />} {raw.isActive ? 'Hide' : 'Show'}
          </button>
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
          <p className="dash-page__subtitle">The battle shown on the home page. Only live challenges are visible to visitors.</p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn--gold" onClick={() => open(null)}>
            <Plus size={16} /> Add Challenge
          </button>
        )}
      </div>

      <Notice tone={notice?.tone}>{notice?.text}</Notice>
      <Notice tone="error">{error?.message}</Notice>

      <DataTable
        searchable={false}
        emptyLabel={loading ? 'Loading…' : 'No challenges yet.'}
        columns={columns}
        rows={(data?.challenges ?? []).map((c) => ({ id: c.id, raw: c }))}
      />

      <Modal isOpen={Boolean(editing)} title={editing === 'new' ? 'Add challenge' : 'Edit challenge'} onClose={() => setEditing(null)}>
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
          <div className="auth-form__row">
            <Field id="fc-a" label="Side 1" icon={Users} error={errors.teamAName}>
              <input id="fc-a" type="text" placeholder="e.g. Ambassadors of Christ Choir" value={form.teamAName} onChange={update('teamAName')} />
            </Field>
            <Field id="fc-b" label="Side 2" icon={Users} error={errors.teamBName}>
              <input id="fc-b" type="text" placeholder="e.g. Chorale de Kigali" value={form.teamBName} onChange={update('teamBName')} />
            </Field>
          </div>
          <Field id="fc-prize" label="Grand prize (optional)" icon={Gift} error={errors.prize}>
            <input id="fc-prize" type="text" placeholder="e.g. 5,000,000 RWF" value={form.prize} onChange={update('prize')} />
          </Field>
          <Field id="fc-note" label="Note under the prize (optional)" icon={FileText} error={errors.prizeNote}>
            <input id="fc-note" type="text" value={form.prizeNote} onChange={update('prizeNote')} />
          </Field>
          <div className="auth-form__row">
            <Field id="fc-label" label="Button text (optional)" icon={FileText} error={errors.buttonLabel}>
              <input id="fc-label" type="text" value={form.buttonLabel} onChange={update('buttonLabel')} />
            </Field>
            <Field id="fc-link" label="Button opens (optional)" icon={Link2} error={errors.buttonLink}>
              <input id="fc-link" type="text" placeholder="/events or https://…" value={form.buttonLink} onChange={update('buttonLink')} />
            </Field>
          </div>
          <div className="auth-form__row">
            <Field id="fc-start" label="Starts (optional)" icon={CalendarDays} error={errors.startsAt}>
              <input id="fc-start" type="date" value={form.startsAt} onChange={update('startsAt')} />
            </Field>
            <Field id="fc-end" label="Ends (optional)" icon={CalendarDays} error={errors.endsAt}>
              <input id="fc-end" type="date" value={form.endsAt} onChange={update('endsAt')} />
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
