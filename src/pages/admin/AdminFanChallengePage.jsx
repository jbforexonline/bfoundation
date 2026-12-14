import { useRef, useState } from 'react';
import { Plus, Crown, Gift, Pencil, Trash2, Eye, EyeOff, CalendarDays, FileText, Flag, Camera, User } from 'lucide-react';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Field from '../../components/ui/Field';
import Notice from '../../components/ui/Notice';
import useApi from '../../hooks/useApi';
import { api, formatDateTime, initialsOf } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import '../../components/dashboard/DashboardPage.scss';
import '../../components/auth/AuthForm.scss';

const STATE = {
  LIVE: ['Live', 'success'],
  SCHEDULED: ['Scheduled', 'warning'],
  ENDED: ['Ended', 'neutral'],
  HIDDEN: ['Hidden', 'danger'],
  DRAFT: ['Add 2+ people', 'warning'],
};
const MAX_ENTRIES = 10;
const small = { padding: '6px 12px', fontSize: '0.78rem' };
const EMPTY = { title: 'Ultimate Fan Challenge', ribbon: '', prize: '', prizeNote: '', startsAt: '', endsAt: '', isActive: true, contestantIds: [] };

// The date fields are in Kigali time (UTC+2), whatever the computer is set to.
const toLocal = (iso) => (iso ? new Date(new Date(iso).getTime() + 2 * 3600 * 1000).toISOString().slice(0, 16) : '');
const toIso = (local) => (local ? new Date(`${local}:00+02:00`).toISOString() : null);

const toForm = (c) => ({
  title: c.title,
  ribbon: c.ribbon ?? '',
  prize: c.prize ?? '',
  prizeNote: c.prizeNote ?? '',
  startsAt: toLocal(c.startsAt),
  endsAt: toLocal(c.endsAt),
  isActive: c.isActive,
  contestantIds: c.contestants.filter((x) => x.contestantId).map((x) => x.contestantId),
});

const Thumb = ({ entry, size = 44 }) => (
  <span
    style={{
      width: size,
      height: size,
      borderRadius: '50%',
      overflow: 'hidden',
      flex: 'none',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#1a1006',
      color: '#f0a93a',
      fontWeight: 700,
      border: '1px solid #2a2620',
    }}
  >
    {entry.profileImage ? <img src={entry.profileImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : initialsOf(entry.name)}
  </span>
);

// Choose existing contestants for the battle (their photo and name are used).
function ContestantPicker({ selected, onChange }) {
  const [search, setSearch] = useState('');
  const { data, loading } = useApi('/admin/contestants', { limit: 100, status: 'ACTIVE' });
  const all = data?.contestants ?? [];
  const q = search.trim().toLowerCase();
  const shown = all.filter((c) => !q || (c.displayName ?? c.name).toLowerCase().includes(q) || c.category?.name?.toLowerCase().includes(q));
  const toggle = (id) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <strong style={{ fontSize: '0.9rem' }}>Choose contestants ({selected.length} selected)</strong>
      <input
        type="text"
        placeholder="Search contestants…"
        aria-label="Search contestants"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #2a2620', background: 'transparent', color: '#fff' }}
      />
      <div style={{ maxHeight: 190, overflowY: 'auto', border: '1px solid #2a2620', borderRadius: 8 }}>
        {loading && <p style={{ padding: 10, color: '#a8a49b' }}>Loading…</p>}
        {!loading && shown.length === 0 && <p style={{ padding: 10, color: '#a8a49b' }}>No contestants found.</p>}
        {shown.map((c) => (
          <label key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 10px', cursor: 'pointer', borderBottom: '1px solid #1c1812' }}>
            <input type="checkbox" checked={selected.includes(c.id)} onChange={() => toggle(c.id)} />
            <Thumb entry={{ name: c.displayName ?? c.name, profileImage: c.profileImage }} size={30} />
            <span style={{ flex: 1, minWidth: 0 }}>
              {c.displayName ?? c.name}
              <span style={{ color: '#a8a49b' }}> · {c.category?.name}</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

// Photos + names to add while creating a new battle (uploaded right after the battle is saved).
function DraftEntries({ drafts, onChange }) {
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const picker = useRef(null);

  const add = () => {
    if (name.trim().length < 2) return setError('Enter the name.');
    if (!file) return setError('Choose a photo.');
    onChange([...drafts, { name: name.trim(), subtitle: subtitle.trim(), file, preview: URL.createObjectURL(file) }]);
    setName('');
    setSubtitle('');
    setFile(null);
    setError('');
  };

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <strong style={{ fontSize: '0.9rem' }}>Or add people with a photo ({drafts.length} added)</strong>
      {drafts.map((d, i) => (
        <div key={d.preview} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src={d.preview} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover' }} />
          <span style={{ flex: 1 }}>
            {d.name}
            {d.subtitle && <span style={{ color: '#a8a49b' }}> · {d.subtitle}</span>}
          </span>
          <button type="button" className="btn btn--outline" style={small} onClick={() => onChange(drafts.filter((_, j) => j !== i))} aria-label={`Remove ${d.name}`}>
            <Trash2 size={13} />
          </button>
        </div>
      ))}
      <div className="auth-form__row">
        <Field id="fc-draft-name" label="Name" icon={User}>
          <input id="fc-draft-name" type="text" placeholder="e.g. Jean Claude" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field id="fc-draft-sub" label="Short label (optional)" icon={FileText}>
          <input id="fc-draft-sub" type="text" placeholder="e.g. Musician" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
        </Field>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { setFile(e.target.files?.[0] ?? null); e.target.value = ''; }} />
        <button type="button" className="btn btn--outline" style={small} onClick={() => picker.current?.click()}>
          <Camera size={14} /> {file ? file.name.slice(0, 22) : 'Choose photo'}
        </button>
        <button type="button" className="btn btn--gold" style={small} onClick={add}>
          <Plus size={14} /> Add person
        </button>
      </div>
      <Notice tone="error">{error}</Notice>
    </div>
  );
}

// The photos + names shown in the battle. The admin uploads them here (no contestant account needed).
function EntriesEditor({ challenge, onChanged }) {
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const picker = useRef(null);
  const replaceInput = useRef(null);
  const replaceTarget = useRef(null);
  const entries = challenge.contestants;

  const choose = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const add = async () => {
    if (name.trim().length < 2) return setError('Enter the name.');
    if (!file) return setError('Choose a photo.');
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.append('photo', file);
      form.append('name', name.trim());
      if (subtitle.trim()) form.append('subtitle', subtitle.trim());
      const d = await api(`/admin/fan-challenges/${challenge.id}/entries`, { method: 'POST', form });
      setName('');
      setSubtitle('');
      setFile(null);
      setPreview('');
      onChanged(d._message);
    } catch (err) {
      setError(err.fieldErrors?.name || err.fieldErrors?.photo || err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (entry) => {
    if (!window.confirm(`Remove ${entry.name}?`)) return;
    try {
      const d = await api(`/admin/fan-challenges/${challenge.id}/entries/${entry.id}`, { method: 'DELETE' });
      onChanged(d._message);
    } catch (err) {
      setError(err.message);
    }
  };

  const replacePhoto = async (e) => {
    const f = e.target.files?.[0];
    const entry = replaceTarget.current;
    e.target.value = '';
    if (!f || !entry) return;
    try {
      const form = new FormData();
      form.append('photo', f);
      const d = await api(`/admin/fan-challenges/${challenge.id}/entries/${entry.id}/photo`, { method: 'POST', form });
      onChanged(d._message);
    } catch (err) {
      setError(err.message);
    }
  };

  const rename = async (entry) => {
    const next = window.prompt('Name', entry.name);
    if (next === null || next.trim() === entry.name || next.trim().length < 2) return;
    try {
      const d = await api(`/admin/fan-challenges/${challenge.id}/entries/${entry.id}`, { method: 'PATCH', body: { name: next.trim() } });
      onChanged(d._message);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 10, padding: '12px 0', borderTop: '1px solid #2a2620', borderBottom: '1px solid #2a2620' }}>
      <strong style={{ fontSize: '0.9rem' }}>
        Photos in this battle ({entries.length}/{MAX_ENTRIES}) — add at least 2
      </strong>
      <input ref={replaceInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={replacePhoto} />
      {entries.map((c) => (
        <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Thumb entry={c} />
          <span style={{ flex: 1, minWidth: 0 }}>
            {c.name}
            {c.category && <span style={{ color: '#a8a49b' }}> · {c.category}</span>}
          </span>
          {!c.contestantId && (
            <>
              <button type="button" className="btn btn--outline" style={small} onClick={() => rename(c)} aria-label={`Rename ${c.name}`}>
                <Pencil size={13} />
              </button>
              <button
                type="button"
                className="btn btn--outline"
                style={small}
                onClick={() => {
                  replaceTarget.current = c;
                  replaceInput.current?.click();
                }}
                aria-label={`Change photo of ${c.name}`}
              >
                <Camera size={13} />
              </button>
              <button type="button" className="btn btn--outline" style={small} onClick={() => remove(c)} aria-label={`Remove ${c.name}`}>
                <Trash2 size={13} />
              </button>
            </>
          )}
          {c.contestantId && <span style={{ fontSize: '0.75rem', color: '#a8a49b' }}>linked contestant</span>}
        </div>
      ))}

      {entries.length < MAX_ENTRIES && (
        <div style={{ display: 'grid', gap: 8 }}>
          <div className="auth-form__row">
            <Field id="fc-entry-name" label="Name" icon={User}>
              <input id="fc-entry-name" type="text" placeholder="e.g. Jean Claude" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field id="fc-entry-sub" label="Short label (optional)" icon={FileText}>
              <input id="fc-entry-sub" type="text" placeholder="e.g. Musician" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
            </Field>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {preview && <img src={preview} alt="" style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }} />}
            <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={choose} />
            <button type="button" className="btn btn--outline" style={small} onClick={() => picker.current?.click()}>
              <Camera size={14} /> {file ? 'Change photo' : 'Choose photo'}
            </button>
            <button type="button" className="btn btn--gold" style={small} disabled={busy} onClick={add}>
              <Plus size={14} /> {busy ? 'Adding…' : 'Add to battle'}
            </button>
          </div>
        </div>
      )}
      <Notice tone="error">{error}</Notice>
    </div>
  );
}

export default function AdminFanChallengePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const { data, error, loading, reload } = useApi('/admin/fan-challenges');
  const [editing, setEditing] = useState(null); // null | 'new' | challenge id
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [drafts, setDrafts] = useState([]); // people with photos queued while creating a new battle

  const challenges = data?.challenges ?? [];
  const editedChallenge = editing && editing !== 'new' ? challenges.find((c) => c.id === editing) : null;

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  const open = (challenge) => {
    setEditing(challenge ? challenge.id : 'new');
    setForm(challenge ? toForm(challenge) : EMPTY);
    setDrafts([]);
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
    if (!form.endsAt) missing.endsAt = 'Choose when the battle ends.';
    setErrors(missing);
    setFormError('');
    if (Object.keys(missing).length) return;

    setSaving(true);
    const body = { ...form };
    // new battle with nobody chosen: it only has the photo entries; when editing, always send the list so un-ticking works
    if (!editedChallenge && !body.contestantIds.length) delete body.contestantIds;
    // leave untouched dates alone: the form has no seconds
    if (editedChallenge && form.startsAt === toLocal(editedChallenge.startsAt)) delete body.startsAt;
    else body.startsAt = toIso(form.startsAt);
    if (editedChallenge && form.endsAt === toLocal(editedChallenge.endsAt)) delete body.endsAt;
    else body.endsAt = toIso(form.endsAt);
    try {
      if (!editedChallenge) {
        const d = await api('/admin/fan-challenges', { method: 'POST', body });
        // upload the people added with a photo in this form
        const failed = [];
        for (const draft of drafts) {
          try {
            const fd = new FormData();
            fd.append('photo', draft.file);
            fd.append('name', draft.name);
            if (draft.subtitle) fd.append('subtitle', draft.subtitle);
            await api(`/admin/fan-challenges/${d.challenge.id}/entries`, { method: 'POST', form: fd });
          } catch {
            failed.push(draft.name);
          }
        }
        setDrafts([]);
        setNotice(
          failed.length
            ? { tone: 'error', text: `Battle created, but these photos did not upload: ${failed.join(', ')}. Edit the battle to add them again.` }
            : { tone: 'success', text: d._message }
        );
        setEditing(null);
      } else {
        const d = await api(`/admin/fan-challenges/${editedChallenge.id}`, { method: 'PATCH', body });
        setNotice({ tone: 'success', text: d._message });
        setEditing(null);
      }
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
      label: 'Competitors',
      render: ({ raw }) =>
        raw.contestants.length
          ? [...raw.contestants]
              .sort((a, b) => a.place - b.place)
              .map((c) => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '2px 0' }}>
                  <Thumb entry={c} size={26} />
                  <span>
                    {c.name}
                    {raw.hasVotes && c.contestantId && (
                      <>
                        : <strong>{c.votes.toLocaleString()}</strong> ({c.percent}%)
                      </>
                    )}
                  </span>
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
          {raw.state === 'ENDED' && raw.winners.length > 0 && (
            <div style={{ marginTop: 4 }}>{`${raw.winners.length > 1 ? 'Draw' : 'Winner'}: ${raw.winners.join(', ')}`}</div>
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
              onClick={() => window.confirm(`End “${raw.title}” now?`) && patch(raw, { endsAt: new Date().toISOString() })}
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
            Create a battle, choose contestants and/or add people with a photo and name. Each battle is a slide on the home page.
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
        rows={challenges.map((c) => ({ id: c.id, raw: c }))}
      />

      <Modal isOpen={Boolean(editing)} title={editing === 'new' ? 'New battle' : 'Edit battle'} onClose={() => setEditing(null)}>
        <form className="auth-form" onSubmit={save} noValidate>
          <Notice tone="error">{formError}</Notice>
          <div className="auth-form__row">
            <Field id="fc-title" label="Title" icon={Crown} error={errors.title}>
              <input id="fc-title" type="text" value={form.title} onChange={update('title')} />
            </Field>
            <Field id="fc-ribbon" label="Ribbon (optional)" icon={FileText} error={errors.ribbon}>
              <input id="fc-ribbon" type="text" placeholder="e.g. 3 Months Battle" value={form.ribbon} onChange={update('ribbon')} />
            </Field>
          </div>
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

          {/* Who competes: pick existing contestants and/or add people with a photo. */}
          <ContestantPicker selected={form.contestantIds} onChange={(contestantIds) => setForm((prev) => ({ ...prev, contestantIds }))} />
          {!editedChallenge && <DraftEntries drafts={drafts} onChange={setDrafts} />}
          {errors.contestantIds && <span className="auth-form__error">{errors.contestantIds}</span>}

          <button type="submit" className="btn btn--gold auth-form__submit" disabled={saving}>
            {saving ? 'Saving…' : editedChallenge ? 'Save' : 'Create battle'}
          </button>
        </form>

        {editedChallenge && (
          <EntriesEditor
            challenge={editedChallenge}
            onChanged={(text) => {
              setNotice({ tone: 'success', text });
              reload();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
