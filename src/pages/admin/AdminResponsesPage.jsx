import { useState } from 'react';
import { ThumbsUp, ThumbsDown, Clock3, Eye, Check } from 'lucide-react';
import StatCard from '../../components/ui/StatCard';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Notice from '../../components/ui/Notice';
import useApi from '../../hooks/useApi';
import { api, formatDateTime } from '../../api/client';
import '../../components/dashboard/DashboardPage.scss';

const small = { padding: '6px 12px', fontSize: '0.78rem' };

// Answers sent from the Accept / Reject buttons on the contestant cards of the website.
export default function AdminResponsesPage() {
  const { data, error, loading, reload } = useApi('/admin/contestant-responses', { limit: 100 });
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
      </div>

      <Notice tone={notice?.tone}>{notice?.text}</Notice>
      <Notice tone="error">{error?.message}</Notice>

      <div className="dash-page__stats">
        <StatCard icon={Clock3} label="New" value={stats?.new ?? '—'} />
        <StatCard icon={ThumbsUp} label="Accepted" value={stats?.accepted ?? '—'} />
        <StatCard icon={ThumbsDown} label="Rejected" value={stats?.rejected ?? '—'} />
      </div>

      <DataTable
        emptyLabel={loading ? 'Loading…' : 'No answers yet.'}
        columns={[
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
            {selected.photoUrl && (
              <img src={selected.photoUrl} alt={selected.fullName} style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 8 }} />
            )}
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
