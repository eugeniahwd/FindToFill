import React from 'react';
import { Droplet, Zap } from 'lucide-react';
import type { FacilityWithStatus } from '@/lib/types';

const PLATFORMS = ['Peron 1', 'Peron 2'];

/**
 * A generic schematic, the same shape for every station. It is not surveyed: the label says so and
 * facility positions on it mean nothing.
 */
export const StationLayoutExample: React.FC<{ facilities: FacilityWithStatus[] }> = ({ facilities }) => (
  <section aria-labelledby="layout-heading" className="bg-white p-4 rounded-2xl border border-slate-100 flex flex-col gap-2">
    <h2 id="layout-heading" className="text-sm font-bold text-navy">
      Denah Stasiun
    </h2>
    <p className="rounded-lg bg-[#FFF8D6] px-3 py-2 text-xs font-bold text-[#9A6700]">
      Contoh, bukan denah asli. Jangan dipakai sebagai petunjuk arah.
    </p>

    <div className="flex flex-col gap-1.5 text-center text-[11px] font-semibold text-slate-600">
      <div className="rounded-lg border border-slate-200 py-2">Pintu Masuk dan Loket</div>
      <div className="rounded-lg border border-slate-200 py-2">Gate Tiket</div>
      {PLATFORMS.map((platform, index) => (
        <React.Fragment key={platform}>
          <div className="rounded-lg bg-slate-100 py-2 flex flex-col items-center gap-1.5">
            <span>{platform}</span>
            <span className="flex gap-1.5">
              {facilities
                .filter((_, i) => i % PLATFORMS.length === index)
                .map((f) => {
                  const Icon = f.type === 'water' ? Droplet : Zap;
                  return (
                    <span
                      key={f.id}
                      role="img"
                      aria-label={f.name}
                      className={`w-7 h-7 rounded-full flex items-center justify-center ${
                        f.type === 'water' ? 'bg-[#011638] text-white' : 'bg-[#FFD233] text-[#011638]'
                      }`}
                    >
                      <Icon size={14} aria-hidden="true" />
                    </span>
                  );
                })}
            </span>
          </div>
          <div className="border-t-4 border-dashed border-slate-300" aria-hidden="true" />
        </React.Fragment>
      ))}
    </div>
  </section>
);
