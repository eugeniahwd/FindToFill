'use client';

import React, { useState } from 'react';
import { useLocation } from '@/context/LocationContext';
import { BottomSheet } from '../common/BottomSheet';
import { KRL_STATION_LINES } from './krlStations';

/**
 * Bottom sheet for choosing a station; opened through setShowStationPicker on any page. Only
 * database stations can be chosen; the other KRL stations are listed as coming soon.
 */
export const StationPickerSheet: React.FC = () => {
  const { stations, selectedStation, selectStation, showStationPicker, setShowStationPicker } = useLocation();
  const [query, setQuery] = useState('');

  const search = query.trim().toLowerCase();
  const matches = (name: string) => name.toLowerCase().includes(search);
  const availableNames = new Set(stations.map((st) => st.name));
  const available = stations.filter((st) => matches(st.name));
  const upcoming = KRL_STATION_LINES.map(({ line, stations: names }) => ({
    line,
    names: names.filter((name) => !availableNames.has(name) && matches(name)),
  })).filter((group) => group.names.length > 0);

  return (
    <BottomSheet
      isOpen={showStationPicker}
      onClose={() => setShowStationPicker(false)}
      title="Pilih Stasiun KRL"
      description="Data fasilitas baru tersedia di stasiun uji coba. Stasiun lain segera hadir."
    >
      <div className="flex flex-col gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Cari stasiun"
          placeholder="Cari stasiun..."
          className="min-touch-target w-full px-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#00628C]"
        />
        {available.map((st) => {
          const isSelected = selectedStation.id === st.id;
          return (
            <button
              key={st.id}
              onClick={() => selectStation(st)}
              className={`min-touch-target w-full text-left p-3.5 rounded-xl border flex items-center justify-between transition-colors ${
                isSelected
                  ? 'border-[#011638] bg-[#011638]/5 font-semibold text-navy'
                  : 'border-slate-100 hover:bg-slate-50 text-slate-800'
              }`}
            >
              <div>
                <div className="font-bold text-sm text-navy">Stasiun {st.name}</div>
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  {st.lines.map((line) => (
                    <span
                      key={line}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-[#C8E6FF] text-[#00628C] font-medium"
                    >
                      {line}
                    </span>
                  ))}
                </div>
              </div>

              {isSelected && <span className="text-xs font-bold text-[#00628C]">Terpilih</span>}
            </button>
          );
        })}

        {upcoming.map(({ line, names }) => (
          <section key={line} aria-label={line} className="pt-2">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{line}</h3>
            <ul>
              {names.map((name) => (
                <li key={name} className="py-2.5 px-1 flex items-center justify-between gap-3 border-b border-slate-100">
                  <span className="text-sm text-slate-500">{name}</span>
                  <span className="text-[11px] text-slate-500 bg-slate-100 rounded-md px-2 py-0.5 shrink-0">
                    Segera hadir
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {available.length === 0 && upcoming.length === 0 && (
          <p className="py-4 text-center text-sm text-slate-500">Stasiun tidak ditemukan.</p>
        )}
      </div>
    </BottomSheet>
  );
};
