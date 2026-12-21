import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero';
import FanChallenge from '../components/FanChallenge';
import Notice from '../components/ui/Notice';
import useApi from '../hooks/useApi';
import { formatDateTime } from '../api/client';
import './ContestantsPage.scss';

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

const STATE_LABEL = { SCHEDULED: 'Not started yet', LIVE: 'Voting is open', ENDED: 'Ended' };

// Ultimate Fan Challenge page: the live battle plus the list of everyone competing.
export default function FanChallengePage() {
  const { data, error, loading } = useApi('/fan-challenges');
  const challenges = data?.challenges ?? [];

  return (
    <>
      <PageHero
        eyebrow="Ultimate Fan Challenge"
        title="Ultimate Fan Challenge"
        description="Head-to-head battles decided by fan votes. Open a contestant to see their page and vote."
      />

      <FanChallenge />

      <section className="contestants-page section">
        <div className="contestants-page__inner">
          <Notice tone="error">{error?.message}</Notice>
          {loading && <p className="contestants-page__empty">Loading contestants…</p>}
          {!loading && !challenges.length && <p className="contestants-page__empty">No challenge contestants yet.</p>}

          {challenges.map((ch) => (
            <div key={ch.id} style={{ marginBottom: 40 }}>
              <h2 style={{ marginBottom: 4 }}>{ch.title}</h2>
              <p className="contestants-page__category" style={{ marginBottom: 16 }}>
                {STATE_LABEL[ch.state] ?? ch.state}
                {ch.state === 'SCHEDULED' && ch.startsAt ? ` · starts ${formatDateTime(ch.startsAt)}` : ''}
              </p>
              <div className="contestants-page__grid">
                {ch.contestants.map((c) => {
                  const page = c.contestantId ? `/contestants/${c.contestantId}` : `/fan-challenge/${c.id}`;
                  return (
                    <div className="contestants-page__card" key={c.id}>
                      <Link to={page} aria-label={`View ${c.name}`} style={{ display: 'contents' }}>
                        <div className="contestants-page__avatar" style={c.profileImage ? { padding: 0, overflow: 'hidden' } : undefined}>
                          {c.profileImage ? (
                            <img src={c.profileImage} alt={c.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            initials(c.name)
                          )}
                        </div>
                      </Link>
                      <p className="contestants-page__name">
                        <Link to={page} style={{ color: 'inherit' }}>{c.name}</Link>
                      </p>
                      {c.category && <p className="contestants-page__category">{c.category}</p>}
                      {ch.state !== 'SCHEDULED' && <p className="contestants-page__votes">{c.percent ?? 0}% of the votes</p>}
                      <Link to={page} className="btn btn--gold contestants-page__cta">
                        {ch.state === 'LIVE' ? 'Vote Now' : 'View'}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
