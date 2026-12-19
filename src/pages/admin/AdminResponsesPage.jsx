import { useState } from 'react';
import { ThumbsUp, ThumbsDown, Clock3, Eye, Check, RefreshCw } from 'lucide-react';
import StatCard from '../../components/ui/StatCard';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Notice from '../../components/ui/Notice';
import useApi, { useApiAll } from '../../hooks/useApi';
import { api, formatDateTime } from '../../api/client';
import '../../components/dashboard/DashboardPage.scss';

const small = { padding: '6px 12px', fontSize: '0.78rem' };

// Photo sent with an answer; shows initials if the image can't be loaded.
function Photo({ url, name, size = 40 }) {
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size, borderRadius: size > 60 ? 8 : '50%', flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#1a1006', color: '#f0a93a', fontWeight: 700, overflow: 'hidden' };
  if (!url || failed) return <span style={box}>{(name || '?').trim().slice(0, 1).toUpperCase()}</span>;
  return <img src={url} alt={name} onError={() => setFailed(true)} style={{ ...box, objectFit: 'cover' }} />;
}

// Answers sent from the Accept / Reject buttons on the contestant cards of the website.
export default function AdminResponsesPage() {
  const { data, error, loading, reload } = useApiAll('/admin/contestant-responses', { limit: 100 });
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState(null);

  const verify = async (r) => {
    try {
      const d = await api(`/admin/contestant-responses/${r.id}/verify`, { method: 'POST' });
      setNotice({ tone: 'success', text: d._message });
      setSelected(null);
      reload();
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    }
  };

  const responses = data?.responses ?? [];
  const stats = data?.stats;

  return (
    <div className="dash-page">
      <div className="dash-page__header">
        <div>
          <h1 className="dash-page__title">Accept / Reject answers</h1>
          <p className="dash-page__subtitle">
            People answer the competition request from their contestant page or from the Ultimate Fan Challenge. Their details and reason arrive here, and you verify them.
          </p>
        </div>
        <button type="button" className="btn btn--outline" style={small} disabled={loading} onClick={reload}>
          <RefreshCw size={14} /> {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <Notice tone={notice?.tone}>{notice?.text}</Notice>
      <Notice tone="error">{error?.message}</Notice>

      <div className="dash-page__stats">
        <StatCard icon={Clock3} label="New" value={stats?.new ?? '—'} />
        <StatCard icon={ThumbsUp} label="Accepted" value={stats?.accepted ?? '—'} />
        <StatCard icon={ThumbsDown} label="Rejected" value={stats?.rejected ?? '—'} />
      </div>

      <DataTable
        filterKeys={['decision','status']}
        emptyLabel={loading ? 'Loading…' : 'No answers yet.'}
        columns={[
          { key: 'photo', label: 'Photo', render: (row) => <Photo url={row.raw.photoUrl} name={row.who} /> },
          { key: 'contestant', label: 'For' },
          { key: 'who', label: 'Sent by' },
          { key: 'contact', label: 'Contact' },
          {
            key: 'decision',
            label: 'Answer',
            render: (row) => <Badge tone={row.decision === 'ACCEPT' ? 'success' : 'danger'}>{row.decision === 'ACCEPT' ? 'Accepted' : 'Rejected'}</Badge>,
          },
          { key: 'date', label: 'Received' },
          { key: 'status', label: 'Status', render: (row) => <Badge tone={row.status === 'NEW' ? 'warning' : 'neutral'}>{row.status === 'NEW' ? 'Not verified' : 'Verified'}</Badge> },
          {
            key: 'actions',
            label: 'Actions',
            render: (row) => (
              <button type="button" className="btn btn--outline" style={small} onClick={() => setSelected(row.raw)}>
                <Eye size={14} /> View
              </button>
            ),
          },
        ]}
        rows={responses.map((r) => ({
          id: r.id,
          contestant: r.contestant?.name ?? (r.entry ? `${r.entry.name} (Fan Challenge)` : '—'),
          who: r.fullName,
          contact: `${r.email} · ${r.phone}`,
          decision: r.decision,
          date: formatDateTime(r.createdAt),
          status: r.status,
          raw: r,
        }))}
      />

      <Modal isOpen={Boolean(selected)} title="Answer details" onClose={() => setSelected(null)}>
        {selected && (
          <div style={{ display: 'grid', gap: 10, fontSize: '0.88rem', lineHeight: 1.6 }}>
            {selected.photoUrl && <Photo key={selected.id} url={selected.photoUrl} name={selected.fullName} size={120} />}
            <p>
              <Badge tone={selected.decision === 'ACCEPT' ? 'success' : 'danger'}>{selected.decision === 'ACCEPT' ? 'Accepted' : 'Rejected'}</Badge>{' '}
              for <strong>{(selected.contestant ?? selected.entry)?.name}</strong> ({(selected.contestant ?? selected.entry)?.category})
            </p>
            <p>
              <strong>Name:</strong> {selected.fullName}
            </p>
            <p>
              <strong>Email:</strong> {selected.email} · <strong>Phone:</strong> {selected.phone}
            </p>
            <p style={{ whiteSpace: 'pre-line' }}>
              <strong>Reason:</strong> {selected.reason}
            </p>
            <p style={{ color: '#a8a49b' }}>Received {formatDateTime(selected.createdAt)}</p>
            {selected.status === 'NEW' && (
              <button type="button" className="btn btn--gold" onClick={() => verify(selected)}>
                <Check size={15} /> Verify
              </button>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
