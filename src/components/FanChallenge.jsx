import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Crown, ThumbsUp } from 'lucide-react';
import CountdownTimer from './CountdownTimer';
import useApi from '../hooks/useApi';
import { formatDateTime, initialsOf } from '../api/client';
import './FanChallenge.scss';

const REFRESH_MS = 30000;

function Competitor({ contestant: c, state, won }) {
  const highlighted = won || (state === 'LIVE' && c.leading);
  return (
    <li className={`fan-challenge__team ${highlighted ? 'is-leading' : ''}`}>
      <div className="fan-challenge__crest">{c.profileImage ? <img src={c.profileImage} alt={c.name} /> : initialsOf(c.name)}</div>
      <p className="fan-challenge__name">{c.name}</p>
      <p className="fan-challenge__category">{c.category}</p>
      {state !== 'SCHEDULED' && (
        <>
          <div className="fan-challenge__bar">
            <span style={{ width: `${c.percent}%` }} />
          </div>
          <p className="fan-challenge__percent">{c.percent}%</p>
        </>
      )}
      {highlighted && (
        <span className="fan-challenge__lead">
          <Crown size={13} /> {won ? 'Winner' : 'Leading'}
        </span>
      )}
      {state === 'LIVE' && (
        <Link to={`/vote?contestant=${c.id}`} className="btn btn--gold fan-challenge__vote">
          <ThumbsUp size={15} /> Vote
        </Link>
      )}
    </li>
  );
}

function headline(c) {
  if (c.state === 'SCHEDULED') return `Starts ${formatDateTime(c.startsAt)}`;
  if (c.state === 'LIVE') return c.endsAt ? 'Voting ends in' : 'Voting is open';
  if (!c.winners.length) return 'The battle ended with no votes';
  return c.winners.length > 1 ? `It’s a draw: ${c.winners.join(' and ')}` : `${c.winners[0]} won the battle!`;
}

// Battles between contestants, managed in Admin Dashboard → Fan Challenge.
export default function FanChallenge() {
  const { data, reload } = useApi('/fan-challenges');
  const challenges = data?.challenges ?? [];
  const live = challenges.some((c) => c.state === 'LIVE');

  useEffect(() => {
    if (!live) return undefined;
    const timer = setInterval(reload, REFRESH_MS);
    return () => clearInterval(timer);
  }, [live, reload]);

  if (!challenges.length) return null;

  return (
    <section className="fan-challenge section" id="fan-challenge">
      {challenges.map((c) => (
        <div className="fan-challenge__inner" key={c.id}>
          <header className="fan-challenge__head">
            <div className="fan-challenge__badge">
              <Crown size={26} aria-hidden="true" />
              <h3>{c.title}</h3>
              {c.ribbon && <span className="fan-challenge__ribbon">{c.ribbon}</span>}
            </div>
            <div className="fan-challenge__status">
              <p>{headline(c)}</p>
              {c.state === 'LIVE' && c.endsAt && <CountdownTimer key={c.endsAt} targetDate={new Date(c.endsAt)} />}
            </div>
            {(c.prize || c.prizeNote) && (
              <div className="fan-challenge__prize">
                {c.prize && (
                  <>
                    <p className="fan-challenge__prize-label">Grand Prize</p>
                    <p className="fan-challenge__prize-value">{c.prize}</p>
                  </>
                )}
                {c.prizeNote && <p className="fan-challenge__prize-note">{c.prizeNote}</p>}
              </div>
            )}
          </header>

          <ul className={`fan-challenge__matchup ${c.contestants.length === 2 ? 'fan-challenge__matchup--duel' : ''}`}>
            {c.contestants.map((contestant) => (
              <Competitor
                key={contestant.id}
                contestant={contestant}
                state={c.state}
                won={c.state === 'ENDED' && contestant.leading}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
