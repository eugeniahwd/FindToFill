import React from 'react';
import { render, screen } from '@testing-library/react';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EffectiveStatus } from '@/lib/types';

describe('StatusBadge Component', () => {
  const statuses: { status: EffectiveStatus; expectedText: string }[] = [
    { status: 'available', expectedText: 'Tersedia' },
    { status: 'empty', expectedText: 'Kosong' },
    { status: 'broken', expectedText: 'Rusak' },
    { status: 'under_maintenance', expectedText: 'Sedang perawatan' },
    { status: 'unknown', expectedText: 'Belum ada laporan' },
  ];

  statuses.forEach(({ status, expectedText }) => {
    it(`renders correct text, role, and accessible label for "${status}"`, () => {
      render(<StatusBadge status={status} />);
      const badge = screen.getByRole('status');
      expect(badge).toBeInTheDocument();
      expect(badge).toHaveTextContent(expectedText);
      expect(badge).toHaveAttribute('aria-label', `Status: ${expectedText}`);
    });
  });
});
