import { useEffect, useState } from 'react';
import { Gift, Receipt, ThumbsUp } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHero from '../components/PageHero';
import PayVoteModal from '../components/PayVoteModal';
import Notice from '../components/ui/Notice';
import useApi from '../hooks/useApi';
import { api } from '../api/client';
import { usePaymentConfig } from '../api/payments';
import { useAuth } from '../auth/AuthContext';
import './VotePage.scss';

function initials(name) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

// Was this contestant's voting link opened in this browser tab? (Share & Promote stats)
const viaLink = (id) => {
  try {
    return sessionStorage.getItem(`bf_via_${id}`) === '1';
  } catch {
    return false;
  }
};

// Every vote is paid (any number of votes, no account needed).
// /vote?contestant=<id> is the contestant's shareable voting link: it opens their category,
// highlights them and records the click. Fans can also spend bonus votes (from referrals).
export default function VotePage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const { data: catData } = useApi('/categories');
  const categories = (catData?.categories ?? []).filter((c) => c.contestantCount > 0);
  const [activeCategory, setActiveCategory] = useState(params.get('category'));
  const active = categories.find((c) => c.slug === activeCategory) ?? categories[0];
  const { data, loading } = useApi(active ? '/contestants' : null, { category: active?.slug, limit: 100, sort: 'name' });
  const [notice, setNotice] = useState(null);
  const [sending, setSending] = useState(null);
  const [paying, setPaying] = useState(null); // contestant someone is paying votes for
  const [shared, setShared] = useState(null); // contestant from the voting link
  const [balance, setBalance] = useState(0); // bonus / purchased votes
  const sharedId = params.get('contestant');
  const payConfig = usePaymentConfig();

  // Voting link: open the contestant's category and count the click once per tab.
  useEffect(() => {
    if (!sharedId) return;
    api(`/contestants/${sharedId}`, { auth: false })
      .then((d) => {
        setShared(d.contestant);
        setActiveCategory(d.contestant.category.slug);
        try {
          if (!sessionStorage.getItem(`bf_via_${sharedId}`)) {
            sessionStorage.setItem(`bf_via_${sharedId}`, '1');
            api(`/contestants/${sharedId}/share-events`, { method: 'POST', body: { type: 'click' }, auth: false }).catch(() => {});
          }
        } catch {
          /* storage unavailable */
        }
      })
      .catch(() => setShared(null));
  }, [sharedId]);

  useEffect(() => {
    if (user?.role !== 'FAN') return;
    api('/referrals/me')
      .then((d) => setBalance(d.voteBalance))
      .catch(() => {});
  }, [user]);

  // Every vote is paid: "Vote" opens the checkout (any number of votes; no account needed).
  const startVote = (contestant) => {
    setNotice(null);
    if (user && user.role !== 'FAN') {
      setNotice({ tone: 'info', text: 'Only fans and visitors can vote. Log out of this account to vote.' });
      return;
    }
    setPaying(contestant);
  };

  const spendBonusVote = async (contestant) => {
    setNotice(null);
    setSending(contestant.id);
    try {
      const d = await api('/votes/spend', { method: 'POST', body: { contestantId: contestant.id, votes: 1, viaShareLink: viaLink(contestant.id) } });
      setBalance(d.voteBalance);
      setNotice({ tone: 'success', text: `Bonus vote added for ${contestant.name}. You have ${d.voteBalance} left.`, receipt: d.vote.id });
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setSending(null);
    }
  };

  const contestants = data?.contestants ?? [];

  return (
    <>
      <PageHero
        eyebrow="Vote"
        title="Cast your vote"
        description="Pick a category and support the nominee you believe deserves it. Choose any number of votes and pay with Mobile Money. No account needed, and your receipt is sent to your email."
      >
        <div className="vote-tabs" role="tablist" aria-label="Award category">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={cat.id === active?.id}
              className={cat.id === active?.id ? 'is-active' : ''}
              onClick={() => {
                setActiveCategory(cat.slug);
                setNotice(null);
              }}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </PageHero>

      <section className="vote-page section">
        <div className="vote-page__inner">
          {shared && !notice && (
            <Notice tone="info">
              You opened {shared.name}&rsquo;s voting link — find them below in {shared.category.name}.
            </Notice>
          )}
          {user?.role === 'FAN' && balance > 0 && (
            <p className="vote-page__confirm" role="status">
              <Gift size={16} /> You have {balance} bonus vote{balance === 1 ? '' : 's'}. Use them on any contestant below.
            </p>
          )}
          <Notice tone={notice?.tone}>{notice?.text}</Notice>
          {notice?.receipt && (
            <Link to={`/receipt/${notice.receipt}`} className="btn btn--outline" style={{ marginBottom: 20 }}>
              <Receipt size={16} /> Get receipt
            </Link>
          )}
          {payConfig && !payConfig.enabled && (
            <Notice tone="info">Voting payments are not open right now. Please check back soon.</Notice>
          )}
          {!active && catData && <Notice tone="info">No contestants are open for votes yet.</Notice>}
          {active && loading && <p className="vote-page__votes">Loading contestants…</p>}

          <div className="vote-page__grid">
            {contestants.map((nominee) => {
              return (
                <div
                  className="vote-page__card"
                  key={nominee.id}
                  style={shared?.id === nominee.id ? { borderColor: '#f0a93a', boxShadow: '0 0 0 2px rgba(240,169,58,0.35)' } : undefined}
                >
                  <Link to={`/contestants/${nominee.id}`} aria-label={`View ${nominee.displayName ?? nominee.name}`} style={{ display: 'contents' }}>
                    <div className="vote-page__avatar" style={nominee.profileImage ? { padding: 0, overflow: 'hidden' } : undefined}>
                      {nominee.profileImage ? (
                        <img src={nominee.profileImage} alt={nominee.displayName ?? nominee.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        initials(nominee.displayName ?? nominee.name)
                      )}
                    </div>
                  </Link>
                  <p className="vote-page__name">
                    <Link to={`/contestants/${nominee.id}`} style={{ color: 'inherit' }}>{nominee.displayName ?? nominee.name}</Link>
                  </p>
                  {/* Level badge instead of the vote count (exact counts are admin-only). */}
                  <p className="vote-page__votes">{nominee.level.label}</p>
                  <button
                    type="button"
                    className="btn btn--gold vote-page__btn"
                    onClick={() => startVote(nominee)}
                    disabled={!payConfig?.enabled}
                  >
                    <ThumbsUp size={16} /> Vote
                  </button>
                  {user?.role === 'FAN' && balance > 0 && (
                    <button
                      type="button"
                      className="btn btn--outline vote-page__btn"
                      style={{ marginTop: 8 }}
                      disabled={sending === nominee.id}
                      onClick={() => spendBonusVote(nominee)}
                    >
                      <Gift size={16} /> Use bonus vote
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {paying && (
        <PayVoteModal
          contestant={paying}
          testMode={payConfig?.mode === 'test'}
          onClose={() => setPaying(null)}
          onPaid={(p) => setNotice({ tone: 'success', text: `${p.votes} paid vote${p.votes === 1 ? '' : 's'} added for ${p.contestant?.name ?? 'your contestant'}. Thank you!`, receipt: p.id })}
        />
      )}
    </>
  );
}
