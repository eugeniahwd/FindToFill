'use client';

import React, { useState } from 'react';
import { Droplet, Flag, Zap } from 'lucide-react';
import { BottomSheet } from '@/components/common/BottomSheet';
import type { FacilityWithStatus } from '@/lib/types';

/** Fixed bottom button that asks which facility to report. */
export const ReportPicker: React.FC<{ facilities: FacilityWithStatus[] }> = ({ facilities }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <div className="fixed bottom-[var(--bottom-nav-height)] left-0 right-0 z-30 flex justify-center px-4 pb-2 pointer-events-none">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="pointer-events-auto min-touch-target w-full max-w-md py-3.5 px-4 rounded-2xl bg-[#FFD233] text-[#011638] font-bold text-sm shadow-xl flex items-center justify-center gap-2 border-2 border-white"
        >
          <Flag size={18} className="text-[#9A6700]" aria-hidden="true" />
          <span>Laporkan Kondisi Fasilitas</span>
        </button>
      </div>

      <BottomSheet
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Pilih Fasilitas"
        description="Fasilitas mana yang ingin kamu laporkan?"
      >
        <div className="flex flex-col gap-2">
          {facilities.map((facility) => {
            const Icon = facility.type === 'water' ? Droplet : Zap;
            return (
              <a
                key={facility.id}
                href={`/report/${facility.id}`}
                className="min-touch-target p-3 rounded-xl border border-slate-200 flex items-center gap-3 hover:bg-slate-50"
              >
                <Icon size={18} className="text-[#00628C] shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-navy">{facility.name}</span>
                  <span className="block text-xs text-slate-500">{facility.locationDetail || facility.platform}</span>
                </span>
              </a>
            );
          })}
        </div>
      </BottomSheet>
    </>
  );
};
