'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { prepareSearch, searchDescriptions, searchStructures } from '@/lib/search';
import type { Structure } from '@/lib/structures';
import { useAnatomyStore } from '@/store/useAnatomyStore';

/** More than this is too much to look through: better to type another letter. */
const MOST_ROWS = 40;

/**
 * The search in the toolbar: finds any structure in the body by name, and
 * shows it in the 3D view when it is picked.
 */
export default function SearchBox() {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const showStructure = useAnatomyStore((s) => s.showStructure);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  const isOpen = open && text.trim() !== '';
  const byName = isOpen ? searchStructures(text) : [];
  const results = byName.length > 0 || !isOpen ? byName : searchDescriptions(text);
  const rows = results.slice(0, MOST_ROWS);

  const pick = (structure: Structure) => {
    showStructure(structure);
    setOpen(false);
    input.current?.blur(); // so the keyboard shortcuts work again
  };

  const handleKey = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setOpen(false);
      input.current?.blur();
    } else if (event.key === 'Enter') {
      if (rows[active]) pick(rows[active]);
    } else if (rows.length > 0 && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : rows.length - 1;
      setActive((active + step) % rows.length);
    }
  };

  const activeRow = useRef<HTMLLIElement>(null);
  useEffect(() => {
    activeRow.current?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  return (
    <div className="relative flex-1 max-w-xs h-[30px]">
      {/* The toolbar has little room left on most screens, so this gets wider while it is used. */}
      <div className="@container absolute inset-y-0 right-0 w-full focus-within:w-80 transition-[width]">
        <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label="Search any structure"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={rows[active] && `${listId}-${active}`}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          title="Search any structure"
          placeholder="Search any structure..."
          value={text}
          onFocus={(e) => { prepareSearch(); e.target.select(); setOpen(true); setActive(0); }}
          onBlur={() => setOpen(false)}
          onChange={(e) => { setText(e.target.value); setOpen(true); setActive(0); }}
          onKeyDown={handleKey}
          className="w-full h-full bg-[#0d1525] border border-[#1e293b] rounded-lg pl-9 pr-7 @max-[8rem]:pr-2 text-xs text-gray-300 placeholder-gray-600 @max-[8rem]:placeholder-transparent text-ellipsis focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-colors"
        />
        {text && (
          <button
            onMouseDown={(e) => e.preventDefault()} // keeps the box in use
            onClick={() => { setText(''); input.current?.focus(); }}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-gray-300 @max-[8rem]:hidden"
            title="Clear search"
          >
            <X size={12} />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          onMouseDown={(e) => e.preventDefault()} // keeps the box in use while the list is clicked or scrolled
          className="absolute top-full mt-1 right-0 w-80 max-w-[calc(100vw-1rem)] bg-[#1a2235] border border-[#2a3a50] rounded-lg shadow-xl whitespace-normal overflow-hidden"
        >
          {results.length === 0 && (
            <p className="px-3 py-3 text-xs text-gray-400">No structure has that name.</p>
          )}
          {byName.length === 0 && results.length > 0 && (
            <p className="px-3 py-2 text-[10px] text-gray-500 border-b border-[#2a3a50]">
              No structure has that name. It is mentioned in the description of:
            </p>
          )}
          <ul id={listId} role="listbox" aria-label="Search results" className="max-h-[60vh] overflow-y-auto">
            {rows.map((structure, i) => (
              <li
                key={`${structure.system} ${structure.id} ${structure.title}`}
                ref={i === active ? activeRow : undefined}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => pick(structure)}
                className={`px-3 py-1.5 cursor-pointer ${i === active ? 'bg-cyan-500/15' : ''}`}
              >
                <p className="text-xs text-gray-200">{structure.title}</p>
                <p className="text-[10px] text-gray-500">{structure.where}</p>
              </li>
            ))}
          </ul>
          {results.length > rows.length && (
            <p className="px-3 py-2 text-[10px] text-gray-500 border-t border-[#2a3a50]">
              {results.length - rows.length} more. Type more letters to find the right one.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
