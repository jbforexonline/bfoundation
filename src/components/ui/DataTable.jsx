import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import './DataTable.scss';

const PAGE_SIZES = [10, 25, 50, 100, 250, 500, 1000];

/**
 * Generic table for dashboard lists, with search, filters and pagination.
 * columns: [{ key, label, render?(row) }]
 * rows: array of objects
 * searchable: if true, shows a search box filtering on all string values
 * filterKeys: column keys (plain text/number values in `row[key]`) that get a dropdown filter,
 *             built from the values found in the rows (e.g. ['category', 'status'])
 * pageSize: rows per page to start with (the user can change it)
 */
export default function DataTable({ columns, rows, searchable = true, filterKeys = [], pageSize = 25, emptyLabel = 'Nothing here yet.' }) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({});
  const [size, setSize] = useState(pageSize);
  const [page, setPage] = useState(1);

  // dropdown options for each filter: the distinct values present in the rows
  const options = useMemo(
    () =>
      filterKeys
        .map((key) => ({
          key,
          label: columns.find((c) => c.key === key)?.label ?? key,
          values: [...new Set(rows.map((r) => r[key]).filter((v) => v !== undefined && v !== null && v !== '' && typeof v !== 'object'))]
            .map(String)
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
        }))
        .filter((o) => o.values.length > 1),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, filterKeys.join('|')]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter(
      (row) =>
        Object.entries(filters).every(([key, value]) => !value || String(row[key]) === value) &&
        (!q || Object.values(row).some((val) => String(val).toLowerCase().includes(q)))
    );
  }, [rows, query, filters]);

  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, pages);
  const start = (current - 1) * size;
  const visible = filtered.slice(start, start + size);
  const filtering = Boolean(query.trim()) || Object.values(filters).some(Boolean);

  // go back to the first page whenever the search, a filter or the page size changes
  useEffect(() => setPage(1), [query, filters, size]);

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const clear = () => {
    setQuery('');
    setFilters({});
  };

  // page numbers to show: first, last, and a few around the current one
  const numbers = [];
  for (let n = 1; n <= pages; n += 1) {
    if (n === 1 || n === pages || Math.abs(n - current) <= 1) numbers.push(n);
    else if (numbers[numbers.length - 1] !== '…') numbers.push('…');
  }

  return (
    <div className="data-table">
      {(searchable || options.length > 0) && (
        <div className="data-table__toolbar">
          {searchable && (
            <div className="data-table__search">
              <Search size={16} />
              <input type="text" placeholder="Search..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
          )}
          {options.map((o) => (
            <select
              key={o.key}
              className="data-table__select"
              aria-label={`Filter by ${o.label}`}
              value={filters[o.key] ?? ''}
              onChange={(e) => setFilter(o.key, e.target.value)}
            >
              <option value="">All {o.label.toLowerCase()}</option>
              {o.values.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          ))}
          {filtering && (
            <button type="button" className="data-table__clear" onClick={clear}>
              Clear filters
            </button>
          )}
        </div>
      )}

      <div className="data-table__scroll">
        <table>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="data-table__empty">
                  {filtering ? 'No results match your search or filters.' : emptyLabel}
                </td>
              </tr>
            )}
            {visible.map((row, i) => (
              <tr key={row.id ?? start + i}>
                {columns.map((col) => (
                  <td key={col.key}>{col.render ? col.render(row) : row[col.key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filtered.length > 0 && (
        <div className="data-table__footer">
          <span className="data-table__count">
            Showing {start + 1}–{Math.min(start + size, filtered.length)} of {filtered.length}
            {filtering && rows.length !== filtered.length ? ` (filtered from ${rows.length})` : ''}
          </span>
          <label className="data-table__per">
            Per page
            <select value={size} onChange={(e) => setSize(Number(e.target.value))}>
              {[...new Set([...PAGE_SIZES, pageSize])].sort((a, b) => a - b).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          {pages > 1 && (
            <nav className="data-table__pager" aria-label="Pagination">
              <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}>
                <ChevronLeft size={16} />
              </button>
              {numbers.map((n, i) =>
                n === '…' ? (
                  <span key={`gap${i}`} className="data-table__gap">…</span>
                ) : (
                  <button key={n} type="button" className={n === current ? 'is-active' : ''} aria-current={n === current ? 'page' : undefined} onClick={() => setPage(n)}>
                    {n}
                  </button>
                )
              )}
              <button type="button" aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)}>
                <ChevronRight size={16} />
              </button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
