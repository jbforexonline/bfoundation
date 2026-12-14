import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Link2, Trophy, Vote } from 'lucide-react';
import SocialLinks from './SocialLinks';
import useApi from '../../hooks/useApi';
import RespondButtons from './RespondButtons';
import PayVoteModal from '../PayVoteModal';
import { usePaymentConfig } from '../../api/payments';
import './PersonProfile.scss';

// Where this person stands in the Ultimate Fan Challenge: share of the votes and a Vote button while it is open.
function Progress({ standing, name, onVote }) {
  const live = standing.state === 'LIVE';
  const status = standing.state === 'ENDED' ? (standing.leading ? 'Winner' : 'Battle ended') : standing.state === 'SCHEDULED' ? 'Not started yet' : standing.leading ? 'Leading' : 'In the battle';
  return (
    <section className="person__panel person__panel--wide person__progress">
      <h2>{standing.challenge} — votes</h2>
      <div className="person__progress-row">
        <strong>{name}</strong>
        <span>{status}</span>
      </div>
      <div className="person__bar" role="progressbar" aria-valuenow={standing.percent} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${standing.percent}%` }} />
      </div>
      <p className="person__progress-percent">{standing.percent}% of the votes</p>
      {standing.rivals.map((r) => (
        <div key={r.id} className="person__rival">
          <span>{r.name}</span>
          <span>{r.percent}%</span>
        </div>
      ))}
      {live && (
        <button type="button" className="btn btn--gold" onClick={onVote}>
          <Vote size={16} /> Vote for {name}
        </button>
      )}
    </section>
  );
}

// Verified people who accepted, with the photo they sent.
function Supporter({ s }) {
  const [broken, setBroken] = useState(false);
  return (
    <li className="person__supporter">
      {broken ? <span>{initials(s.name)}</span> : <img src={s.photoUrl} alt={s.name} loading="lazy" onError={() => setBroken(true)} />}
      <small>{s.name}</small>
    </li>
  );
}

function Supporters({ endpoint }) {
  const { data } = useApi(endpoint);
  const list = data?.supporters ?? [];
  if (!list.length) return null;
  return (
    <section className="person__panel person__panel--wide">
      <h2>Verified supporters ({list.length})</h2>
      <ul className="person__supporters">
        {list.map((s) => (
          <Supporter key={s.id} s={s} />
        ))}
      </ul>
    </section>
  );
}

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

// Full single page for one person (a contestant or an Ultimate Fan Challenge entry):
// big portrait, details, and the Accept / Reject request.
export default function PersonProfile({ backTo, backLabel, name, realName, photo, tags = [], bio, socials, video, voteTo, respondTarget, respondEndpoint, supportersEndpoint, standing, voteTarget, onVoted }) {
  const [broken, setBroken] = useState(false);
  const [copied, setCopied] = useState(false);
  const [paying, setPaying] = useState(false);
  const payConfig = usePaymentConfig();
  // a person with no vote link (Ultimate Fan Challenge) is voted for in a payment window; hidden only once voting is closed
  const canVote = Boolean(voteTarget) && !voteTo && (!standing || standing.votable);
  const showPhoto = photo && !broken;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <article className="person">
      <header className="person__hero">
        {showPhoto && <div className="person__backdrop" style={{ backgroundImage: `url(${photo})` }} aria-hidden="true" />}
        <div className="person__hero-inner">
          <Link to={backTo} className="person__back"><ArrowLeft size={15} /> {backLabel}</Link>

          <div className="person__head">
            <div className="person__portrait">
              {showPhoto ? <img src={photo} alt={name} onError={() => setBroken(true)} /> : <span>{initials(name)}</span>}
            </div>

            <div className="person__intro">
              <h1>{name}</h1>
              {realName && realName !== name && <p className="person__real">{realName}</p>}
              <ul className="person__tags">
                {tags.filter(Boolean).map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <SocialLinks socials={socials} size={18} className="person__socials" />
              <div className="person__actions">
                {voteTo && (
                  <Link to={voteTo} className="btn btn--gold">
                    <Vote size={16} /> Vote Now
                  </Link>
                )}
                {canVote && (
                  <button type="button" className="btn btn--gold" onClick={() => setPaying(true)}>
                    <Vote size={16} /> Vote Now
                  </button>
                )}
                <button type="button" className="btn btn--outline" onClick={copyLink}>
                  {copied ? <Check size={16} /> : <Link2 size={16} />} {copied ? 'Link copied' : 'Copy page link'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="person__body">
        {standing && voteTarget && <Progress standing={standing} name={name} onVote={() => setPaying(true)} />}

        <section className="person__panel">
          <h2>About</h2>
          {bio ? <p className="person__bio">{bio}</p> : <p className="person__muted">No biography has been added yet.</p>}
          {video && (
            <a href={video} target="_blank" rel="noreferrer" className="person__video">
              <Trophy size={15} /> Watch the introduction video
            </a>
          )}
        </section>

        <section className="person__panel person__panel--request" id="request">
          <h2>Competition request</h2>
          <p className="person__muted">
            Are you <strong>{name}</strong>? Tell the BFOUNDATION team whether you accept or decline to compete. Fill in your names, email, phone, photo and your reason.
          </p>
          <RespondButtons contestant={respondTarget} endpoint={respondEndpoint} />
        </section>

        {supportersEndpoint && <Supporters endpoint={supportersEndpoint} />}
      </div>
      {paying && voteTarget && (
        <PayVoteModal
          contestant={voteTarget}
          testMode={payConfig?.mode === 'test'}
          onClose={() => setPaying(false)}
          onPaid={() => {
            setPaying(false);
            onVoted?.();
          }}
        />
      )}
    </article>
  );
}
