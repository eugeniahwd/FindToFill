'use client';

import React, { useState } from 'react';
import { useLocation } from '@/context/LocationContext';
import { lineColor } from '@/lib/mock/exampleStations';
import { KRL_STATION_LINES } from '@/lib/mock/krlStations';
import { BottomSheet } from '../common/BottomSheet';

/**
 * Bottom sheet for choosing a station, grouped and colour coded by KRL line; opened through
 * setShowStationPicker on any page.
 */
export const StationPickerSheet: React.FC = () => {
  const { allStations, selectedStation, selectStation, showStationPicker, setShowStationPicker } = useLocation();
  const [query, setQuery] = useState('');

  const search = query.trim().toLowerCase();
  const byName = new Map(allStations.map((st) => [st.name, st]));
  const groups = KRL_STATION_LINES.map(({ lineId, line, stations }) => ({
    line,
    color: lineColor(lineId),
    stations: stations
      .filter((name) => name.toLowerCase().includes(search))
      .flatMap((name) => byName.get(name) ?? []),
  })).filter((group) => group.stations.length > 0);

  return (
    <BottomSheet
      isOpen={showStationPicker}
      onClose={() => setShowStationPicker(false)}
      title="Pilih Stasiun KRL"
      description="Stasiun bertanda Contoh belum punya data fasilitas asli."
    >
      <div className="flex flex-col gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Cari stasiun"
          placeholder="Cari stasiun..."
          className="min-touch-target w-full px-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-[#00628C]"
        />

        {groups.map(({ line, color, stations }) => (
          <section key={line} aria-label={line}>
            <h3 className="flex items-center gap-2 text-xs font-bold text-navy uppercase tracking-wider mb-1.5">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
              {line}
            </h3>
            <div className="flex flex-col gap-1.5">
              {stations.map((st) => {
                const isSelected = selectedStation.id === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => selectStation(st)}
                    aria-pressed={isSelected}
                    style={{ borderLeftColor: color }}
                    className={`min-touch-target w-full text-left px-3 py-2 rounded-lg border border-l-4 flex items-center justify-between gap-2 text-sm text-navy ${
                      isSelected ? 'bg-[#011638]/5 font-bold border-slate-300' : 'border-slate-100 hover:bg-slate-50'
                    }`}
                  >
                    <span>Stasiun {st.name}</span>
                    <span className="text-[11px] text-slate-500 shrink-0">
                      {isSelected ? 'Terpilih' : st.isDemoData && !st.isPilot ? 'Contoh' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        {groups.length === 0 && (
          <p className="py-4 text-center text-sm text-slate-500">Stasiun tidak ditemukan.</p>
        )}
      </div>
    </BottomSheet>
  );
};
