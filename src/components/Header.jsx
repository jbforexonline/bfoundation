import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { DASHBOARD_PATHS, useAuth } from '../auth/AuthContext';
import { Search, ChevronDown } from 'lucide-react';
import './Header.scss';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Contestants', to: '/contestants' },
  { label: 'Ultimate Fan Challenge', to: '/#fan-challenge', badge: 'NEW' },
  { label: 'Nominate', to: '/nominate' },
  { label: 'Vote', to: '/vote' },
  { label: 'Contact Us', to: '/contact' },
];

export default function Header({ onLoginClick, onSignUpClick }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  return (
    <header className="header">
      <div className="header__inner">
        <Link className="header__brand" to="/">
          <img className="header__logo" src="/logo-64.png" srcSet="/logo-64.png 1x, /logo-256.png 4x" width="44" height="44" alt="BFOUNDATION.RW logo" />
          <span className="header__brand-text">
            <span className="header__brand-name">BFOUNDATION.RW</span>
            <span className="header__brand-tag">
              RECOGNIZING EXCELLENCE.<br />
              EMPOWERING <em>POTENTIAL.</em>
            </span>
          </span>
        </Link>

        {/* Only the search icon shows; clicking it expands the field. */}
        <form
          className={`header__search ${searchOpen ? 'is-open' : ''}`}
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const q = query.trim();
            if (q) navigate(`/contestants?q=${encodeURIComponent(q)}`);
            setSearchOpen(false);
            setQuery('');
          }}
        >
          <button
            type="button"
            className="header__search-toggle"
            aria-label={searchOpen ? 'Close search' : 'Open search'}
            aria-expanded={searchOpen}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setSearchOpen((open) => !open);
              if (!searchOpen) setTimeout(() => inputRef.current?.focus(), 0);
            }}
          >
            <Search size={18} strokeWidth={2} />
          </button>
          <input
            ref={inputRef}
            type="text"
            placeholder="Search contestants…"
            aria-label="Search contestants"
            tabIndex={searchOpen ? 0 : -1}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setSearchOpen(false)}
            onBlur={() => !query.trim() && setSearchOpen(false)}
          />
        </form>

        <nav className="header__nav" aria-label="Primary">
          <ul>
            {NAV_LINKS.map((link) => (
              <li key={link.label}>
                <Link
                  to={link.to}
                  className={pathname === link.to ? 'is-active' : ''}
                >
                  {link.label}
                  {link.hasDropdown && <ChevronDown size={14} />}
                  {link.badge && <span className="header__badge">{link.badge}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header__actions">
          {user ? (
            <>
              <button className="header__login" type="button" onClick={() => logout().then(() => navigate('/'))}>
                Log Out
              </button>
              <button
                className="btn btn--gold header__signup"
                type="button"
                onClick={() => navigate(DASHBOARD_PATHS[user.role] ?? '/')}
              >
                My Dashboard
              </button>
            </>
          ) : (
            <>
              <button className="header__login" type="button" onClick={onLoginClick}>
                Log In
              </button>
              <button
                className="btn btn--gold header__signup"
                type="button"
                onClick={onSignUpClick}
              >
                Sign Up
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
