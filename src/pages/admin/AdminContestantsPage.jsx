import { useState } from 'react';
import {
  Users, UserCheck, Award, Ban, CheckCircle2, Plus, User, Mail, Phone, Lock, LayoutGrid, BadgeCheck, Trash2,
  Pencil, Star, Instagram, Youtube, Facebook, Twitter, Music2, Globe, ImagePlus, X, Send, Copy, Check, KeyRound,
} from 'lucide-react';
import StatCard from '../../components/ui/StatCard';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Field from '../../components/ui/Field';
import Notice from '../../components/ui/Notice';
import ResetUserPasswordModal from '../../components/ResetUserPasswordModal';
import useApi, { useApiAll } from '../../hooks/useApi';
import { uploadAdminPhoto } from '../../api/uploads';
import { api, initialsOf, titleCase } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import '../../components/auth/AuthForm.scss';
import '../../components/dashboard/DashboardPage.scss';
import './AdminContestantsPage.scss';

const STATUS_TONE = { ACTIVE: 'success', PENDING: 'warning', SUSPENDED: 'danger' };
const MAX_PHOTOS = 10;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const EMPTY_FORM = {
  fullName: '',
  stageName: '',
  email: '',
  phone: '',
  category: '',
  bio: '',
  instagram: '',
  tiktokUrl: '',
  youtubeUrl: '',
  facebookUrl: '',
  xUrl: '',
  portfolioUrl: '',
  password: '',
  verified: false,
  approve: true, // true = ACTIVE now (+ email), false = save as PENDING
  sendEmail: true, // untick to approve without emailing the contestant
};
const SOCIAL_FIELDS = [
  ['instagram', 'Instagram', Instagram, '@their.handle'],
  ['tiktokUrl', 'TikTok', Music2, 'tiktok.com/@their.name'],
  ['youtubeUrl', 'YouTube', Youtube, 'youtube.com/@their.channel'],
  ['facebookUrl', 'Facebook', Facebook, 'facebook.com/their.page'],
  ['xUrl', 'X / Twitter', Twitter, 'x.com/their.name'],
  ['portfolioUrl', 'Website', Globe, 'https://their-site.rw'],
];
const small = { padding: '6px 10px', fontSize: '0.78rem' };

// Contestant management. "Add Contestant" collects the real name, the stage / social media name,
// social links and photos. Approving (now, or later from the table) emails the contestant their link.
export default function AdminContestantsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const list = useApiAll('/admin/contestants', { limit: 100, sort: 'votes' });
  const stats = useApi('/admin/contestants/stats');
  const categories = useApi('/categories');
  const [notice, setNotice] = useState(null);
  const [isModalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null); // contestant being edited (null = adding)
  const [form, setForm] = useState(EMPTY_FORM);
  const [photos, setPhotos] = useState([]); // already stored in Cloudinary, waiting for Save: [{ url, name }]
  const [uploading, setUploading] = useState(false);
  const [gallery, setGallery] = useState([]); // existing photos when editing
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyPassword = async () => {
    try {
      await navigator.clipboard.writeText(form.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setFormError('Could not copy automatically: select the password and copy it.');
    }
  };
  const [deleting, setDeleting] = useState(null);
  const [keepAccount, setKeepAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const reload = () => {
    list.reload();
    stats.reload();
  };

  const [resetting, setResetting] = useState(null);

  const run = async (fn, success) => {
    setNotice(null);
    try {
      const data = await fn();
      setNotice({ tone: 'success', text: success ?? data._message });
      reload();
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    }
  };

  // Approve (PENDING → ACTIVE) emails the contestant; ACTIVE ↔ SUSPENDED hides / shows them.
  const setStatus = (row, status) =>
    run(
      () =>
        api(`/admin/contestants/${row.id}/status`, {
          method: 'PATCH',
          body: status === 'SUSPENDED' ? { status, reason: 'Suspended from the admin dashboard.' } : { status },
        }),
      row.status === 'PENDING' && status === 'ACTIVE'
        ? `${row.displayName} is approved and now on the website. ${row.email ? `Their link was emailed to ${row.email}.` : ''}`
        : undefined
    );

  const toggleVerified = (row) => run(() => api(`/admin/contestants/${row.id}/verify`, { method: 'PATCH', body: { verified: !row.verified } }));
  const resendEmail = (row) => run(() => api(`/admin/contestants/${row.id}/send-approval-email`, { method: 'POST' }));

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: field === 'verified' ? e.target.checked : e.target.value }));

  const resetPhotos = () => setPhotos([]);

  const openAdd = () => {
    resetPhotos();
    setEditing(null);
    setGallery([]);
    setForm({ ...EMPTY_FORM, category: categories.data?.categories?.[0]?.id ?? '' });
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = async (row) => {
    resetPhotos();
    setErrors({});
    setFormError('');
    try {
      const { contestant: c } = await api(`/admin/contestants/${row.id}`);
      setEditing(c);
      setGallery(c.gallery ?? []);
      setForm({
        ...EMPTY_FORM,
        fullName: c.name,
        stageName: c.stageName ?? '',
        email: c.user.email ?? '',
        phone: c.user.phone ?? '',
        category: c.category.id,
        bio: c.bio ?? '',
        instagram: c.instagram ?? '',
        tiktokUrl: c.tiktokUrl ?? '',
        youtubeUrl: c.youtubeUrl ?? '',
        facebookUrl: c.facebookUrl ?? '',
        xUrl: c.xUrl ?? '',
        portfolioUrl: c.portfolioUrl ?? '',
        verified: c.verified,
      });
      setModalOpen(true);
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    }
  };

  // Each photo is sent to Cloudinary as soon as it is chosen; the preview is the stored image.
  const addPhotos = async (e) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    const room = Math.max(0, MAX_PHOTOS - gallery.length - photos.length);
    const problems = [];
    setUploading(true);
    for (const file of files.slice(0, room)) {
      try {
        const url = await uploadAdminPhoto(file);
        setPhotos((prev) => [...prev, { url, name: file.name }]);
      } catch (err) {
        problems.push(`${file.name}: ${err.message}`);
      }
    }
    if (files.length > room) problems.push(`Only ${MAX_PHOTOS} photos fit.`);
    setFormError(problems.join(' '));
    setUploading(false);
  };

  const removeNewPhoto = (i) => setPhotos((prev) => prev.filter((_, j) => j !== i));

  // Existing photos (edit mode): remove, or make it the profile photo, right away.
  const galleryAction = async (media, action) => {
    try {
      const d =
        action === 'cover'
          ? await api(`/admin/contestants/${editing.id}/media/${media.id}/cover`, { method: 'PATCH' })
          : await api(`/admin/contestants/${editing.id}/media/${media.id}`, { method: 'DELETE' });
      setGallery(d.media);
      reload();
    } catch (err) {
      setFormError(err.message);
    }
  };

  // Uploads the new photos one by one; the first photo of a contestant becomes the profile photo.
  const uploadPhotos = async (contestantId) => {
    const failed = [];
    for (const p of photos) {
      try {
        await api(`/admin/contestants/${contestantId}/media`, { method: 'POST', body: { url: p.url } });
      } catch (err) {
        failed.push(`${p.name}: ${err.message}`);
      }
    }
    return failed;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError('');
    const profile = {
      fullName: form.fullName,
      stageName: form.stageName,
      bio: form.bio,
      instagram: form.instagram,
      tiktokUrl: form.tiktokUrl,
      youtubeUrl: form.youtubeUrl,
      facebookUrl: form.facebookUrl,
      xUrl: form.xUrl,
      portfolioUrl: form.portfolioUrl,
      category: form.category,
    };
    try {
      let contestantId;
      let message;
      if (editing) {
        await api(`/admin/contestants/${editing.id}`, { method: 'PATCH', body: profile });
        if (form.verified !== editing.verified) {
          await api(`/admin/contestants/${editing.id}/verify`, { method: 'PATCH', body: { verified: form.verified } });
        }
        contestantId = editing.id;
        message = `${form.stageName || form.fullName} was updated.`;
      } else {
        const data = await api('/admin/contestants', {
          method: 'POST',
          body: {
            ...profile,
            email: form.email.trim() || undefined,
            phone: form.phone || undefined,
            password: form.password || undefined,
            sendEmail: form.sendEmail,
            verified: form.verified,
            status: form.approve ? 'ACTIVE' : 'PENDING',
          },
        });
        contestantId = data.contestant.id;
        message = data._message;
      }
      const count = photos.length;
      const failed = await uploadPhotos(contestantId);
      resetPhotos();
      setModalOpen(false);
      setNotice({
        tone: failed.length ? 'error' : 'success',
        text: failed.length
          ? `${message} Some photos were not uploaded — ${failed.join('; ')}`
          : `${message}${count ? ` ${count} photo(s) added.` : ''}`,
      });
      reload();
    } catch (err) {
      setErrors(err.fieldErrors);
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteError('');
    try {
      const data = await api(`/admin/contestants/${deleting.id}`, { method: 'DELETE', query: { keepAccount: keepAccount || undefined } });
      setNotice({ tone: 'success', text: data._message });
      setDeleting(null);
      reload();
    } catch (err) {
      setDeleteError(err.message);
    }
  };

  const rows = (list.data?.contestants ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    displayName: c.displayName ?? c.name,
    stageName: c.stageName,
    photo: c.profileImage,
    socials: c.socials ?? {},
    userId: c.user.id, phone: c.user.phone, email: c.user.email,
    category: c.category.name,
    votes: c.voteCount,
    level: c.level.label,
    status: c.status,
    verified: c.verified,
  }));
  const s = stats.data;

  return (
    <div className="dash-page">
      <div className="dash-page__header">
        <div>
          <h1 className="dash-page__title">Contestants</h1>
          <p className="dash-page__subtitle">Add, approve and manage every contestant on the platform.</p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn--gold" onClick={openAdd}>
            <Plus size={16} /> Add Contestant
          </button>
        )}
      </div>

      <Notice tone={notice?.tone}>{notice?.text}</Notice>
      <Notice tone="error">{list.error?.message}</Notice>

      <div className="dash-page__stats">
        <StatCard icon={Users} label="Total Contestants" value={s?.total ?? '—'} sub={s?.byStatus?.PENDING ? `${s.byStatus.PENDING} waiting for approval` : undefined} />
        <StatCard icon={UserCheck} label="Active" value={s?.byStatus?.ACTIVE ?? '—'} />
        <StatCard icon={Award} label="Top Category" value={s?.topCategory?.category?.name ?? '—'} />
      </div>

      <DataTable
        filterKeys={['category','level','status']}
        emptyLabel={list.loading ? 'Loading…' : 'No contestants yet. Approve an application or add one.'}
        columns={[
          {
            key: 'name',
            label: 'Contestant',
            render: (row) => (
              <span className="admin-contestants__who">
                <span className="admin-contestants__thumb">{row.photo ? <img src={row.photo} alt="" /> : initialsOf(row.displayName)}</span>
                <span>
                  <strong>{row.displayName}</strong>
                  {row.stageName && row.stageName !== row.name && <small>{row.name}</small>}
                  {Object.keys(row.socials).length > 0 && <small>{Object.keys(row.socials).length} social link(s)</small>}
                </span>
              </span>
            ),
          },
          { key: 'email', label: 'Login email', render: (row) => row.email || '—' },
          { key: 'category', label: 'Category' },
          { key: 'votes', label: 'Votes', render: (row) => row.votes.toLocaleString() },
          { key: 'level', label: 'Level' },
          {
            key: 'status',
            label: 'Status',
            render: (row) => (
              <>
                <Badge tone={STATUS_TONE[row.status]}>{row.status === 'PENDING' ? 'Waiting for approval' : titleCase(row.status)}</Badge>{' '}
                {row.verified && <Badge tone="gold">Verified</Badge>}
              </>
            ),
          },
          {
            key: 'actions',
            label: 'Actions',
            render: (row) => (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {row.status === 'PENDING' ? (
                  <button type="button" className="btn btn--gold" style={small} onClick={() => setStatus(row, 'ACTIVE')} title="Publish on the website and email the contestant their link">
                    <CheckCircle2 size={14} /> Approve
                  </button>
                ) : row.status === 'ACTIVE' ? (
                  <button type="button" className="btn btn--outline" style={small} onClick={() => setStatus(row, 'SUSPENDED')}>
                    <Ban size={14} /> Suspend
                  </button>
                ) : (
                  <button type="button" className="btn btn--gold" style={small} onClick={() => setStatus(row, 'ACTIVE')}>
                    <CheckCircle2 size={14} /> Activate
                  </button>
                )}
                <button type="button" className="btn btn--outline" style={small} onClick={() => toggleVerified(row)}>
                  <BadgeCheck size={14} /> {row.verified ? 'Unverify' : 'Verify'}
                </button>
                {isAdmin && (
                  <>
                    <button type="button" className="btn btn--outline" style={small} aria-label={`Edit ${row.displayName}`} title="Edit profile, links and photos" onClick={() => openEdit(row)}>
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn--outline"
                      style={small}
                      aria-label={`Reset the password of ${row.displayName}`}
                      title="Reset a forgotten password"
                      onClick={() => setResetting({ id: row.userId, email: row.email, phone: row.phone, name: row.displayName, role: 'CONTESTANT' })}
                    >
                      <KeyRound size={14} />
                    </button>
                    {row.status === 'ACTIVE' && (
                      <button type="button" className="btn btn--outline" style={small} aria-label={`Email ${row.displayName} their link again`} title="Email their link again" onClick={() => resendEmail(row)}>
                        <Send size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn--outline"
                      style={small}
                      aria-label={`Delete ${row.displayName}`}
                      title={row.votes > 0 ? 'Has votes: suspend instead' : 'Delete (added by mistake)'}
                      onClick={() => {
                        setDeleting(row);
                        setKeepAccount(false);
                        setDeleteError('');
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
              </div>
            ),
          },
        ]}
        rows={rows}
      />

      <Modal isOpen={Boolean(deleting)} title={deleting ? `Delete ${deleting.displayName}?` : ''} onClose={() => setDeleting(null)}>
        {deleting && (
          <div style={{ display: 'grid', gap: 14, fontSize: '0.88rem' }}>
            <Notice tone="error">{deleteError}</Notice>
            {deleting.votes > 0 ? (
              <p>
                Fans have already voted for {deleting.displayName}, so this profile can&rsquo;t be deleted without erasing their votes.
                Use <strong>Suspend</strong> to hide it from the website instead.
              </p>
            ) : (
              <>
                <p>Use this when a contestant was added by mistake. Their profile, photos, posts and messages are removed permanently.</p>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input type="checkbox" checked={keepAccount} onChange={(e) => setKeepAccount(e.target.checked)} />
                  Keep their login{deleting.email ? ` (${deleting.email})` : ''} as a normal fan account
                </label>
              </>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              {deleting.votes === 0 && (
                <button type="button" className="btn btn--gold" style={{ background: '#d13b3b', borderColor: '#d13b3b', color: '#fff' }} onClick={confirmDelete}>
                  <Trash2 size={15} /> Delete permanently
                </button>
              )}
              <button type="button" className="btn btn--outline" onClick={() => setDeleting(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={isModalOpen} title={editing ? `Edit ${editing.displayName ?? editing.name}` : 'Add Contestant'} onClose={() => setModalOpen(false)}>
        <form className="auth-form admin-contestants__form" onSubmit={handleSave} noValidate>
          <Notice tone="error">{formError}</Notice>

          <p className="admin-contestants__section">Who they are</p>
          <div className="auth-form__row">
            <Field id="c-name" label="Real name" icon={User} error={errors.fullName}>
              <input id="c-name" type="text" placeholder="e.g. Itahiwacu Bruce" value={form.fullName} onChange={update('fullName')} />
            </Field>
            <Field id="c-stage" label="Name on social media (optional)" icon={Star} error={errors.stageName}>
              <input id="c-stage" type="text" placeholder="e.g. Bruce Melodie" value={form.stageName} onChange={update('stageName')} />
            </Field>
          </div>
          <p className="admin-contestants__hint">The website shows the social media name first, so fans recognise them.</p>
          <Field id="c-category" label="Category" icon={LayoutGrid} error={errors.category} select>
            <select id="c-category" value={form.category} onChange={update('category')}>
              {(categories.data?.categories ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="c-bio" label="Short bio (optional)" error={errors.bio}>
            <textarea id="c-bio" rows={2} maxLength={1000} placeholder="What they do, what they are known for…" value={form.bio} onChange={update('bio')} />
          </Field>

          <p className="admin-contestants__section">Social media (so people who don&rsquo;t know them can watch their work)</p>
          <div className="admin-contestants__socials">
            {SOCIAL_FIELDS.map(([key, label, Icon, placeholder]) => (
              <Field key={key} id={`c-${key}`} label={label} icon={Icon} error={errors[key]}>
                <input id={`c-${key}`} type="text" placeholder={placeholder} value={form[key]} onChange={update(key)} />
              </Field>
            ))}
          </div>

          <p className="admin-contestants__section">Photos (shown on the website — the first one is the profile photo)</p>
          {editing && gallery.length > 0 && (
            <div className="admin-contestants__photos">
              {gallery.map((m) => (
                <div key={m.id} className={`admin-contestants__photo ${m.isCover ? 'is-cover' : ''}`}>
                  <img src={m.url} alt="" />
                  {m.isCover ? (
                    <span className="admin-contestants__cover">Profile photo</span>
                  ) : (
                    <button type="button" className="admin-contestants__cover-btn" onClick={() => galleryAction(m, 'cover')}>
                      Make profile photo
                    </button>
                  )}
                  <button type="button" className="admin-contestants__remove" aria-label="Remove photo" onClick={() => galleryAction(m, 'delete')}>
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="admin-contestants__photos">
            {photos.map((p, i) => (
              <div key={p.url} className="admin-contestants__photo">
                <img src={p.url} alt="" />
                {gallery.length === 0 && i === 0 && <span className="admin-contestants__cover">Profile photo</span>}
                <button type="button" className="admin-contestants__remove" aria-label="Remove photo" onClick={() => removeNewPhoto(i)}>
                  <X size={13} />
                </button>
              </div>
            ))}
            {uploading && <span className="admin-contestants__hint">Uploading…</span>}
            {gallery.length + photos.length < MAX_PHOTOS && !uploading && (
              <label className="admin-contestants__add-photo">
                <ImagePlus size={20} />
                <span>Add photos</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addPhotos} hidden />
              </label>
            )}
          </div>
          <p className="admin-contestants__hint">JPG, PNG or WEBP, up to 5 MB each, {MAX_PHOTOS} photos at most.</p>

          {!editing && (
            <>
              <p className="admin-contestants__section">Login</p>
              <div className="auth-form__row">
                <Field id="c-email" label="Email (optional — the link is sent here)" icon={Mail} error={errors.email}>
                  <input id="c-email" type="email" value={form.email} onChange={update('email')} />
                </Field>
                <Field id="c-phone" label="Phone (optional)" icon={Phone} error={errors.phone}>
                  <input id="c-phone" type="tel" placeholder="+250 7xx xxx xxx" value={form.phone} onChange={update('phone')} />
                </Field>
              </div>
              <Field id="c-password" label="Temporary password (optional)" icon={Lock} error={errors.password}>
                <input id="c-password" type="text" placeholder={form.email ? 'Leave empty: they choose their own from the email link' : 'Leave empty, or set one to share with them'} value={form.password} onChange={update('password')} />
              </Field>
              {form.password && (
                <button type="button" className="btn btn--outline" style={{ ...small, marginBottom: 8 }} onClick={copyPassword}>
                  {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy password'}
                </button>
              )}

              <p className="admin-contestants__section">Approval</p>
              <label className="admin-contestants__choice">
                <input type="radio" name="approve" checked={form.approve} onChange={() => setForm((f) => ({ ...f, approve: true }))} />
                <span>
                  <strong>Approve now</strong> — shown on the website.
                  {!form.email
                    ? ' No email is sent because no email was given.'
                    : form.sendEmail
                      ? ` ${form.email} gets an email with ${form.password ? 'a link to log in.' : 'a link to set their password.'}`
                      : ' No email will be sent.'}
                </span>
              </label>
              {form.approve && form.email && (
                <label className="admin-contestants__choice" style={{ marginLeft: 24 }}>
                  <input type="checkbox" checked={form.sendEmail} onChange={(e) => setForm((f) => ({ ...f, sendEmail: e.target.checked }))} />
                  <span>Send the contestant an email</span>
                </label>
              )}
              <label className="admin-contestants__choice">
                <input type="radio" name="approve" checked={!form.approve} onChange={() => setForm((f) => ({ ...f, approve: false }))} />
                <span>
                  <strong>Save as waiting for approval</strong> — not on the website yet. Click <em>Approve</em> in the table later to publish
                  them and send the email.
                </span>
              </label>
            </>
          )}
          <label className="auth-form__checkbox">
            <input type="checkbox" checked={form.verified} onChange={update('verified')} />
            Give the verified badge
          </label>
          <button type="submit" className="btn btn--gold auth-form__submit" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save Changes' : form.approve ? 'Create, approve & email the link' : 'Save as waiting for approval'}
          </button>
        </form>
      </Modal>

      {resetting && (
        <ResetUserPasswordModal
          account={resetting}
          onClose={() => setResetting(null)}
          onDone={(text) => {
            setResetting(null);
            setNotice({ tone: 'success', text });
            reload();
          }}
        />
      )}
    </div>
  );
}
