import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Search } from 'lucide-react';
import { COUNTRIES, HOME_COUNTRY_COUNT } from '../../data/countries';
import './CountrySelect.scss';

// Searchable country picker: type to filter, click (or Enter) to choose.
export default function CountrySelect({ id, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);

  const selected = COUNTRIES.find((c) => c.name === value);
  const q = query.trim().toLowerCase();
  const items = useMemo(
    () => (q ? COUNTRIES.filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q) : COUNTRIES),
    [q]
  );

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const choose = (c) => {
    onChange(c.name);
    setOpen(false);
    setQuery('');
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[active]) choose(items[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="country-select" ref={rootRef}>
      <button
        type="button"
        id={id}
        className="country-select__button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((o) => !o);
          setActive(0);
        }}
      >
        <Globe size={16} />
        <span className="country-select__value">{selected ? `${selected.flag} ${selected.name}` : 'Select your country'}</span>
        <ChevronDown size={16} className={open ? 'is-open' : ''} />
      </button>

      {open && (
        <div className="country-select__panel">
          <div className="country-select__search">
            <Search size={15} />
            <input
              ref={searchRef}
              type="text"
              placeholder="Search country…"
              aria-label="Search country"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
            />
          </div>

          <ul className="country-select__list" role="listbox" ref={listRef}>
            {items.length === 0 && <li className="country-select__empty">No country found.</li>}
            {items.map((c, i) => (
              <li
                key={c.code}
                role="option"
                aria-selected={c.name === value}
                data-active={i === active}
                className={`country-select__option ${i === active ? 'is-active' : ''} ${c.name === value ? 'is-selected' : ''} ${
                  !q && i === HOME_COUNTRY_COUNT - 1 ? 'has-divider' : ''
                }`}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(c);
                }}
              >
                <span>{c.flag}</span>
                <span className="country-select__name">{c.name}</span>
                {c.name === value && <Check size={15} />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
