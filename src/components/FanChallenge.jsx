import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Crown, ThumbsUp } from 'lucide-react';
import CountdownTimer from './CountdownTimer';
import PayVoteModal from './PayVoteModal';
import { usePaymentConfig } from '../api/payments';
import useApi from '../hooks/useApi';
import { formatDateTime } from '../api/client';
import './FanChallenge.scss';

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

const REFRESH_MS = 30000;
const SLIDE_MS = 7000;

function Competitor({ contestant: c, state, won, onVote }) {
  const highlighted = won || (state === 'LIVE' && c.leading);
  const page = c.contestantId ? `/contestants/${c.contestantId}` : `/fan-challenge/${c.id}`;
  const [broken, setBroken] = useState(false); // the photo URL can 404 (file lost on the server)
  return (
    <li className={`fan-challenge__team ${highlighted ? 'is-leading' : ''}`}>
      {/* Click a person to open their own page (details + Accept / Reject). */}
      <Link to={page} className="fan-challenge__person" aria-label={`View ${c.name}`}>
        <div className="fan-challenge__crest">
          {c.profileImage && !broken ? <img src={c.profileImage} alt={c.name} onError={() => setBroken(true)} /> : initials(c.name)}
        </div>
        <p className="fan-challenge__name">{c.name}</p>
      </Link>
      {c.category && <p className="fan-challenge__category">{c.category}</p>}
      {state !== 'SCHEDULED' && (
        <>
          <div className="fan-challenge__bar" role="progressbar" aria-valuenow={c.percent ?? 0} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${c.percent ?? 0}%` }} />
          </div>
          <p className="fan-challenge__percent">{c.percent ?? 0}%</p>
        </>
      )}
      {highlighted && (
        <span className="fan-challenge__lead">
          <Crown size={13} /> {won ? 'Winner' : 'Leading'}
        </span>
      )}
      {state === 'LIVE' && (
        <button type="button" className="btn btn--gold fan-challenge__vote" onClick={() => onVote({ id: c.id, name: c.name, isEntry: !c.contestantId })}>
          <ThumbsUp size={15} /> Vote
        </button>
      )}
    </li>
  );
}

// The competitors slide sideways by themselves (and with the arrows), one card at a time, then loop.
function Track({ children, paused, versus }) {
  const ref = useRef(null);
  const [scrollable, setScrollable] = useState(false);

  // two cards fill the row, so the arrows only appear when more people do not fit
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const check = () => setScrollable(el.scrollWidth > el.clientWidth + 4);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [children]);

  const slide = (dir) => {
    const el = ref.current;
    if (!el || !el.children.length) return;
    const step = el.children[0].getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || 0);
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    const atStart = el.scrollLeft <= 4;
    if (dir > 0 && atEnd) el.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir < 0 && atStart) el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
    else el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  useEffect(() => {
    if (paused || !scrollable) return undefined;
    const timer = setInterval(() => slide(1), 3500);
    return () => clearInterval(timer);
  }, [paused, scrollable]);

  return (
    <div className="fan-challenge__track-wrap">
      {scrollable && (
        <button type="button" className="fan-challenge__arrow fan-challenge__arrow--prev" aria-label="Previous competitor" onClick={() => slide(-1)}>
          <ChevronLeft size={20} />
        </button>
      )}
      <ul className="fan-challenge__matchup" ref={ref}>
        {children}
      </ul>
      {versus && <span className="fan-challenge__vs" aria-hidden="true">VS</span>}
      {scrollable && (
        <button type="button" className="fan-challenge__arrow fan-challenge__arrow--next" aria-label="Next competitor" onClick={() => slide(1)}>
          <ChevronRight size={20} />
        </button>
      )}
    </div>
  );
}

function headline(c) {
  if (c.state === 'SCHEDULED') return `Starts ${formatDateTime(c.startsAt)}`;
  if (c.state === 'LIVE') return c.endsAt ? 'Voting ends in' : 'Voting is open';
  if (!c.winners.length) return c.hasVotes ? 'The battle ended with no votes' : 'The battle has ended';
  return c.winners.length > 1 ? `Itâ€™s a draw: ${c.winners.join(' and ')}` : `${c.winners[0]} won the battle!`;
}

// Ultimate Fan Challenge: one slide per battle (photos and names added by the admin in
// Admin Dashboard â†’ Fan Challenge). Slides change by themselves, or with the arrows and dots.
export default function FanChallenge() {
  const { data, reload } = useApi('/fan-challenges');
  const challenges = data?.challenges ?? [];
  const live = challenges.some((c) => c.state === 'LIVE');
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [paying, setPaying] = useState(null); // person someone is paying votes for
  const [thanks, setThanks] = useState('');
  const payConfig = usePaymentConfig();
  const count = challenges.length;
  const current = Math.min(index, Math.max(count - 1, 0));

  useEffect(() => {
    if (!live) return undefined;
    const timer = setInterval(reload, REFRESH_MS);
    return () => clearInterval(timer);
  }, [live, reload]);

  useEffect(() => {
    if (count < 2 || paused || paying) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), SLIDE_MS);
    return () => clearInterval(timer);
  }, [count, paused, paying]);

  if (!count) return null;

  const go = (to) => setIndex((to + count) % count);
  const c = challenges[current];

  return (
    <section
      className="fan-challenge section"
      id="fan-challenge"
      aria-roledescription="carousel"
      aria-label="Ultimate Fan Challenge"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="fan-challenge__inner" key={c.id} aria-roledescription="slide" aria-label={`${current + 1} of ${count}`}>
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

        <Track key={c.id} paused={paused} versus={c.contestants.length === 2}>
          {c.contestants.map((contestant) => (
            <Competitor
              key={contestant.id}
              contestant={contestant}
              state={c.state}
              won={c.state === 'ENDED' && contestant.leading}
              onVote={setPaying}
            />
          ))}
        </Track>

        {thanks && <p className="fan-challenge__thanks" role="status">{thanks}</p>}

        {count > 1 && (
          <div className="fan-challenge__nav">
            <button type="button" aria-label="Previous slide" onClick={() => go(current - 1)}>
              <ChevronLeft size={18} />
            </button>
            <div className="fan-challenge__dots">
              {challenges.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Go to slide ${i + 1}`}
                  aria-current={i === current}
                  className={i === current ? 'is-active' : ''}
                  onClick={() => go(i)}
                />
              ))}
            </div>
            <button type="button" aria-label="Next slide" onClick={() => go(current + 1)}>
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
      {paying && (
        <PayVoteModal
          contestant={paying}
          testMode={payConfig?.mode === 'test'}
          onClose={() => setPaying(null)}
          onPaid={(p) => {
            setThanks(`${p.votes} vote${p.votes === 1 ? '' : 's'} added for ${paying.name}. Thank you!`);
            reload();
          }}
        />
      )}
    </section>
  );
}
