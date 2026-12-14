import { useParams } from 'react-router-dom';
import useApi from '../hooks/useApi';
import Notice from '../components/ui/Notice';
import PersonProfile from '../components/contestants/PersonProfile';

// One page per person on the Ultimate Fan Challenge (/fan-challenge/:id), with Accept / Reject.
export default function FanEntryPage() {
  const { id } = useParams();
  const { data, error, loading, reload } = useApi(`/fan-challenge-entries/${id}`);
  const e = data?.entry;

  if (!e) {
    return (
      <section className="section" style={{ paddingTop: '7rem', textAlign: 'center' }}>
        {loading && <p style={{ color: '#a8a49b' }}>Loading…</p>}
        <Notice tone="error">{error?.message}</Notice>
      </section>
    );
  }

  return (
    <PersonProfile
      backTo="/"
      backLabel="Back home"
      name={e.name}
      photo={e.photo}
      tags={[e.challenge, e.subtitle]}
      standing={e.standing}
      voteTarget={{ id: e.id, name: e.name, isEntry: e.isEntry }}
      onVoted={reload}
      respondTarget={{ id: e.id, name: e.name, category: { name: e.challenge } }}
      respondEndpoint={`/fan-challenge-entries/${e.id}/respond`}
      supportersEndpoint={`/fan-challenge-entries/${e.id}/supporters`}
    />
  );
}
