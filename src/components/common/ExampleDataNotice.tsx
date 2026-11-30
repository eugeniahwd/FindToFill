import React from 'react';
import { Info } from 'lucide-react';

/** Shown wherever a station without surveyed data is on screen. */
export const ExampleDataNotice: React.FC = () => (
  <p role="note" className="flex items-start gap-2 p-3 rounded-xl bg-[#FFF8D6] text-xs text-navy">
    <Info size={14} className="shrink-0 mt-px text-[#9A6700]" aria-hidden="true" />
    <span>Data contoh. Fasilitas di stasiun ini belum disurvei, jadi belum bisa dilaporkan atau diulas.</span>
  </p>
);
