import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import useApi from '../hooks/useApi';
import { initialsOf } from '../api/client';
import './FanChallenge.scss';

function Team({ team }) {
  return (
    <div className="fan-challenge__team">
      <div className="fan-challenge__crest">{team.logo ? <img src={team.logo} alt={team.name} /> : initialsOf(team.name)}</div>
      <p>{team.name}</p>
    </div>
  );
}

// Managed in Admin Dashboard → Fan Challenge. Nothing is shown when no challenge is live.
export default function FanChallenge() {
  const { data } = useApi('/fan-challenges');
  const challenges = data?.challenges ?? [];
  if (!challenges.length) return null;

  return (
    <section className="fan-challenge section" id="fan-challenge">
      {challenges.map((c) => (
        <div className="fan-challenge__inner" key={c.id}>
          <div className="fan-challenge__badge">
            <span className="fan-challenge__crown" aria-hidden="true">👑</span>
            <h3>{c.title}</h3>
            {c.ribbon && <span className="fan-challenge__ribbon">{c.ribbon}</span>}
          </div>

          <div className="fan-challenge__matchup">
            <Team team={c.teamA} />
            <span className="fan-challenge__vs">VS</span>
            <Team team={c.teamB} />
          </div>

          <div className="fan-challenge__prize">
            {c.prize && (
              <>
                <p className="fan-challenge__prize-label">Grand Prize</p>
                <p className="fan-challenge__prize-value">{c.prize}</p>
              </>
            )}
            {c.prizeNote && <p className="fan-challenge__prize-note">{c.prizeNote}</p>}
            {c.buttonLink?.startsWith('/') && (
              <Link to={c.buttonLink} className="btn btn--gold">
                {c.buttonLabel || 'Learn more'} <ArrowRight size={16} />
              </Link>
            )}
            {c.buttonLink && !c.buttonLink.startsWith('/') && (
              <a href={c.buttonLink} className="btn btn--gold" target="_blank" rel="noreferrer">
                {c.buttonLabel || 'Learn more'} <ArrowRight size={16} />
              </a>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
