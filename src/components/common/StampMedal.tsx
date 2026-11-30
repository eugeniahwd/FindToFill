import React from 'react';

interface StampMedalProps {
  /** null for a station not stamped yet: the medal stays an empty grey outline. */
  ribbonColor: string | null;
}

const TEETH = 14;
/** A circle with a slightly serrated edge around (12, 9): points alternate between two radii. */
const SERRATED_CIRCLE = `M${Array.from({ length: TEETH * 2 }, (_, i) => {
  const angle = (Math.PI * i) / TEETH;
  const radius = i % 2 === 0 ? 7.6 : 6.6;
  return `${(12 + radius * Math.sin(angle)).toFixed(2)} ${(9 - radius * Math.cos(angle)).toFixed(2)}`;
}).join('L')}Z`;

/** Medal for the stamp map: ribbon in the KRL line colour, yellow serrated badge, no dark outline. */
export const StampMedal: React.FC<StampMedalProps> = ({ ribbonColor }) => {
  const outline = ribbonColor ? 'none' : '#CBD5E1';
  return (
    <svg viewBox="0 0 24 24" width={34} height={34} strokeWidth={1.4} strokeLinejoin="round" aria-hidden="true">
      <path data-part="ribbon" d="M8.2 13 6 22l6-3 6 3-2.2-9z" fill={ribbonColor ?? 'none'} stroke={outline} />
      <path data-part="badge" d={SERRATED_CIRCLE} fill={ribbonColor ? '#FFD233' : '#FFFFFF'} stroke={outline} />
      <circle cx={12} cy={9} r={3.5} fill="none" stroke={ribbonColor ? '#FFF3B0' : '#CBD5E1'} />
    </svg>
  );
};
