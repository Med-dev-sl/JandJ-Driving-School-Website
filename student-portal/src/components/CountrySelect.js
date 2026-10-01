import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Searchable country selector — type to filter instead of scrolling a long list.
 * `value` is the country name (matches the API `countries[].name`), so it drops
 * straight into existing forms that stored a plain select value.
 */
export default function CountrySelect({ countries = [], value = '', onChange, placeholder = 'Type to search your country…', invalid = false }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const boxRef = useRef(null);
  const inputRef = useRef(null);

  const selected = countries.find((c) => c.name === value);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return countries.slice(0, 60);
    return countries
      .filter((c) =>
        c.name.toLowerCase().includes(q) ||
        (c.iso2 || '').toLowerCase() === q ||
        (c.calling_code || '').replace('+', '') === q.replace('+', '')
      )
      .slice(0, 60);
  }, [countries, query]);

  // close on outside click
  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  useEffect(() => { setActive(0); }, [query, open]);

  const pick = (c) => {
    onChange(c.name);
    setQuery('');
    setOpen(false);
    if (inputRef.current) inputRef.current.blur();
  };

  const onKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) { setOpen(true); return; }
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (results[active]) pick(results[active]); }
    else if (e.key === 'Escape') { setOpen(false); setQuery(''); }
  };

  const border = invalid ? '#b42318' : '#f99652';

  return (
    <div ref={boxRef} style={{ position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', border: `1.5px solid ${border}`, borderRadius: 0, background: '#fff' }}>
        <span className="material-icons" style={{ fontSize: 18, color: '#9aa1b1' }}>search</span>
        <input
          ref={inputRef}
          value={open ? query : (selected ? `${selected.flag || ''} ${selected.name}` : '')}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => { setOpen(true); setQuery(''); }}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label="Country"
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls="country-listbox"
          aria-autocomplete="list"
          style={{ flex: 1, border: 'none', outline: 'none', padding: 0, fontSize: 14, background: 'transparent', fontFamily: 'inherit' }}
        />
        {selected && (
          <button
            type="button"
            onClick={() => { onChange(''); setQuery(''); inputRef.current?.focus(); }}
            title="Clear"
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'grid', placeItems: 'center', color: '#9aa1b1' }}
          >
            <span className="material-icons" style={{ fontSize: 16 }}>close</span>
          </button>
        )}
        <span className="material-icons" style={{ fontSize: 18, color: '#9aa1b1', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }}>expand_more</span>
      </div>

      {open && (
        <div id="country-listbox" role="listbox" style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 40,
          maxHeight: 264, overflowY: 'auto', background: '#fff',
          border: '1.5px solid #f99652', borderRadius: 0, boxShadow: '0 14px 34px rgba(16,24,40,.16)',
        }}>
          {!results.length && (
            <div style={{ padding: '12px 14px', fontSize: 13, color: '#6b7280' }}>No country matches “{query}”.</div>
          )}
          {results.map((c, i) => {
            const isSel = c.name === value;
            return (
              <button
                key={c.iso2 || c.name}
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(c)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left',
                  padding: '9px 14px', border: 'none', cursor: 'pointer', fontSize: 14,
                  background: i === active ? '#fff7ed' : (isSel ? '#fcfcfd' : '#fff'),
                  borderBottom: '1px solid #f2f3f5', fontFamily: 'inherit', color: '#181a1f',
                }}
              >
              <span style={{ fontSize: 17, width: 22, textAlign: 'center' }}>{c.flag || '🏳️'}</span>
              <span style={{ flex: 1, fontWeight: isSel ? 800 : 500 }}>{c.name}</span>
              {c.calling_code && <span style={{ fontSize: 11, color: '#9aa1b1' }}>+{String(c.calling_code).replace('+', '')}</span>}
              {isSel && <span className="material-icons" style={{ fontSize: 16, color: '#0f5132' }}>check</span>}
            </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
