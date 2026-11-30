'use client';

import React, { useState } from 'react';
import { KRL_LINES } from '@/lib/map/krlLines';

/**
 * Simplified drawing of the "Denah Stasiun Manggarai" sign at the station: floors, tracks, and
 * platforms in the order the sign shows them. Not to scale; update it if the station changes.
 */
type Row =
  | { kind: 'track'; number: number }
  | { kind: 'platform'; title: string; detail?: string; color: string }
  | { kind: 'area'; title: string; detail?: string; tone: 'paid' | 'free' | 'closed'; exit?: 'A' | 'B' };

interface Floor {
  id: string;
  tab: string;
  title: string;
  rows: Row[];
}

const color = (id: string) => KRL_LINES.find((l) => l.id === id)?.color ?? '#6B7280';
const track = (number: number): Row => ({ kind: 'track', number });
const platform = (title: string, detail: string | undefined, line?: string): Row => ({
  kind: 'platform',
  title,
  detail,
  color: line ? color(line) : '#9CA3AF',
});

const FLOORS: Floor[] = [
  {
    id: 'l2',
    tab: 'Lantai 2',
    title: 'Peron Atas',
    rows: [
      track(9),
      platform('Lin Bogor', 'ke Jakarta Kota', 'bogor'),
      track(10),
      track(11),
      platform('Lin Bogor', 'ke Nambo, Bogor', 'bogor'),
      track(12),
    ],
  },
  {
    id: 'l1',
    tab: 'Lantai 1',
    title: 'Concourse',
    rows: [
      { kind: 'area', title: 'Beranda Peron Commuter Line', detail: 'Tangga, eskalator, lift', tone: 'paid' },
      { kind: 'area', title: 'Beranda Peron Kereta Bandara', tone: 'paid' },
      { kind: 'area', title: 'Area Bebas', tone: 'free' },
    ],
  },
  {
    id: 'g',
    tab: 'Lantai G',
    title: 'Peron Bawah',
    rows: [
      { kind: 'area', title: 'Lobi Timur', detail: 'Pintu masuk Commuter Line', tone: 'free', exit: 'A' },
      { kind: 'area', title: 'Rencana peron KA antarkota', tone: 'closed' },
      track(1),
      platform('Lin Cikarang', 'ke Tanah Abang, Kp. Bandan', 'cikarang'),
      track(2),
      track(3),
      platform('Lin Cikarang', 'ke Bekasi, Cikarang', 'cikarang'),
      track(4),
      track(5),
      platform('Peron', undefined),
      track(6),
      track(7),
      platform('Kereta Bandara', 'Soekarno-Hatta', 'airport'),
      track(8),
      platform('Kereta Bandara', 'Soekarno-Hatta', 'airport'),
      { kind: 'area', title: 'Lobi Barat', detail: 'Pintu masuk Commuter Line', tone: 'free', exit: 'B' },
    ],
  },
];

const EXITS = [
  { id: 'A', to: 'Plaza Timur Manggarai, Jl. Manggarai Utara 2, Halte Transjakarta, Jl. Tambak' },
  { id: 'B', to: 'Terminal Bus Manggarai, Jl. Sultan Agung, Halte Transjakarta, Pasaraya Manggarai' },
];

const WIDTH = 320;
const ROW_HEIGHT = { track: 24, platform: 42, area: 46 } as const;
const TONES = { paid: '#DCEBF7', free: '#F6EBC8', closed: '#D1D5DB' } as const;

function Drawing({ floor }: { floor: Floor }) {
  const tops = floor.rows.reduce<number[]>((all, row, i) => [...all, all[i] + ROW_HEIGHT[row.kind] + 4], [4]);
  const height = tops[floor.rows.length];
  const label = floor.rows
    .map((row) => (row.kind === 'track' ? `jalur ${row.number}` : [row.title, row.detail].filter(Boolean).join(' ')))
    .join(', ');

  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label={`${floor.tab}: ${label}`} className="w-full h-auto">
      {floor.rows.map((row, i) => {
        const y = tops[i];
        if (row.kind === 'track') {
          return (
            <g key={i}>
              {Array.from({ length: 24 }, (_, s) => (
                <rect key={s} x={34 + s * 12} y={y + 5} width={3} height={14} fill="#CBD5E1" />
              ))}
              <line x1={30} x2={WIDTH - 4} y1={y + 8} y2={y + 8} stroke="#64748B" strokeWidth={1.5} />
              <line x1={30} x2={WIDTH - 4} y1={y + 16} y2={y + 16} stroke="#64748B" strokeWidth={1.5} />
              <rect x={2} y={y + 2} width={24} height={20} rx={4} fill="#011638" />
              <text x={14} y={y + 16} textAnchor="middle" fontSize={11} fontWeight={700} fill="#FFFFFF">
                {row.number}
              </text>
            </g>
          );
        }

        const isPlatform = row.kind === 'platform';
        const h = ROW_HEIGHT[row.kind];
        return (
          <g key={i}>
            <rect x={30} y={y} width={WIDTH - 34} height={h} rx={8} fill={isPlatform ? '#EEF2F7' : TONES[row.tone]} />
            {isPlatform && <rect x={30} y={y} width={8} height={h} rx={3} fill={row.color} />}
            <text x={46} y={y + (row.detail ? h / 2 - 3 : h / 2 + 4)} fontSize={11} fontWeight={700} fill="#011638">
              {row.title}
            </text>
            {row.detail && (
              <text x={46} y={y + h / 2 + 12} fontSize={10} fill="#475569">
                {row.detail}
              </text>
            )}
            {isPlatform &&
              // Stairs
              [0, 1, 2, 3].map((s) => (
                <rect key={s} x={WIDTH - 38 + s * 7} y={y + 12 + (3 - s) * 4} width={6} height={6 + s * 4} fill="#64748B" />
              ))}
            {row.kind === 'area' && row.exit && (
              <>
                <rect x={WIDTH - 34} y={y + h / 2 - 11} width={22} height={22} rx={4} fill="#FFD233" />
                <text x={WIDTH - 23} y={y + h / 2 + 5} textAnchor="middle" fontSize={13} fontWeight={700} fill="#011638">
                  {row.exit}
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export const ManggaraiLayout: React.FC = () => {
  const [floorId, setFloorId] = useState('g');
  const floor = FLOORS.find((f) => f.id === floorId) ?? FLOORS[0];

  return (
    <section aria-labelledby="layout-heading" className="bg-white p-4 rounded-2xl border border-slate-100 flex flex-col gap-3">
      <div>
        <h2 id="layout-heading" className="text-sm font-bold text-navy">
          Denah Stasiun
        </h2>
        <p className="text-xs text-slate-500">Disederhanakan dari papan denah di stasiun, tidak sesuai skala.</p>
      </div>

      <div role="tablist" aria-label="Lantai" className="flex p-1 bg-slate-100 rounded-xl">
        {FLOORS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={f.id === floorId}
            onClick={() => setFloorId(f.id)}
            className={`min-touch-target flex-1 rounded-lg text-xs font-bold ${
              f.id === floorId ? 'bg-white text-navy shadow-xs' : 'text-slate-600'
            }`}
          >
            {f.tab}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="flex flex-col gap-2">
        <h3 className="text-xs font-bold text-navy">
          {floor.tab}: {floor.title}
        </h3>
        <Drawing floor={floor} />
      </div>

      <div className="flex flex-col gap-1.5 border-t border-slate-100 pt-2">
        <h3 className="text-xs font-bold text-navy">Arah Keluar</h3>
        {EXITS.map((exit) => (
          <div key={exit.id} className="flex items-start gap-2 text-xs text-slate-600">
            <span className="w-6 h-6 rounded bg-[#FFD233] text-[#011638] font-bold flex items-center justify-center shrink-0">
              {exit.id}
            </span>
            <span>{exit.to}</span>
          </div>
        ))}
      </div>
    </section>
  );
};
