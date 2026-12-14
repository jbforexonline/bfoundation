import { useParams } from 'react-router-dom';
import useApi from '../hooks/useApi';
import Notice from '../components/ui/Notice';
import PersonProfile from '../components/contestants/PersonProfile';

// One page per contestant (/contestants/:id): details plus the Accept / Reject request.
export default function ContestantDetailPage() {
  const { id } = useParams();
  const { data, error, loading } = useApi(`/contestants/${id}`);
  const c = data?.contestant;
  // where they stand in the Ultimate Fan Challenge (only if they are in one)
  const battle = useApi(c ? `/fan-challenge-entries/${c.id}` : null);
  const standing = battle.data?.entry?.standing;

  if (!c) {
    return (
      <section className="section" style={{ paddingTop: '7rem', textAlign: 'center' }}>
        {loading && <p style={{ color: '#a8a49b' }}>Loading…</p>}
        <Notice tone="error">{error?.message}</Notice>
      </section>
    );
  }

  return (
    <PersonProfile
      backTo="/contestants"
      backLabel="All contestants"
      name={c.displayName ?? c.name}
      realName={c.name}
      photo={c.profileImage}
      tags={[c.category?.name, c.level?.label, c.officialNominee ? 'Official Nominee' : null]}
      bio={c.bio}
      socials={c.socials}
      video={c.videoUrl}
      voteTo={`/vote?contestant=${c.id}`}
      respondTarget={c}
      standing={standing}
      voteTarget={{ id: c.id, name: c.displayName ?? c.name, isEntry: false }}
      onVoted={battle.reload}
      supportersEndpoint={`/contestants/${c.id}/supporters`}
    />
  );
}
