'use client';

import React, { useState } from 'react';
import { Check, CheckCircle2, ChevronDown, Droplet, SlidersHorizontal, Sparkles, Zap } from 'lucide-react';

export type FilterValue = 'all' | 'water' | 'charging' | 'available';

const OPTIONS = [
  { id: 'all', label: 'Semua', icon: Sparkles },
  { id: 'water', label: 'Air Minum', icon: Droplet },
  { id: 'charging', label: 'Isi Daya', icon: Zap },
  { id: 'available', label: 'Tersedia Saja', icon: CheckCircle2 },
] as const;

interface FacilityFilterProps {
  selected: FilterValue;
  onChange: (value: FilterValue) => void;
}

/** One "Filter" button that drops down the facility filter options. */
export const FacilityFilter: React.FC<FacilityFilterProps> = ({ selected, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const active = OPTIONS.find((o) => o.id === selected && o.id !== 'all');

  return (
    <div onKeyDown={(e) => e.key === 'Escape' && setIsOpen(false)}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className={`min-touch-target px-4 py-2 rounded-full border text-sm font-medium inline-flex items-center gap-2 transition-colors ${
          active ? 'bg-[#011638] text-white border-[#011638]' : 'bg-white text-slate-700 border-slate-200'
        }`}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        <span>{active ? `Filter: ${active.label}` : 'Filter'}</span>
        <ChevronDown size={16} className={isOpen ? 'rotate-180' : ''} aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          role="radiogroup"
          aria-label="Filter fasilitas"
          className="mt-2 bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden"
        >
          {OPTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected === id}
              onClick={() => {
                onChange(id);
                setIsOpen(false);
              }}
              className="min-touch-target w-full px-4 py-2.5 flex items-center gap-3 text-sm text-navy text-left hover:bg-slate-50 aria-checked:font-bold"
            >
              <Icon size={16} className="text-[#00628C] shrink-0" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {selected === id && <Check size={16} className="text-[#00628C]" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
