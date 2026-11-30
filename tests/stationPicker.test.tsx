import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StationPickerSheet } from '@/components/layout/StationPickerSheet';
import { useLocation } from '@/context/LocationContext';
import type { Station } from '@/lib/types';

jest.mock('@/context/LocationContext', () => ({ useLocation: jest.fn() }));

const tebet: Station = {
  id: 'st-tebet',
  name: 'Tebet',
  lines: ['Bogor Line'],
  latitude: -6.22664,
  longitude: 106.85827,
  isPilot: true,
};
const selectStation = jest.fn();

beforeEach(() => {
  selectStation.mockReset();
  jest.mocked(useLocation).mockReturnValue({
    stations: [tebet],
    selectedStation: tebet,
    selectStation,
    showStationPicker: true,
    setShowStationPicker: jest.fn(),
  } as unknown as ReturnType<typeof useLocation>);
});

describe('station picker', () => {
  it('lets only database stations be chosen', async () => {
    render(<StationPickerSheet />);
    await userEvent.click(screen.getByRole('button', { name: /Stasiun Tebet/ }));
    expect(selectStation).toHaveBeenCalledWith(tebet);
    expect(screen.queryByRole('button', { name: /Bogor$/ })).not.toBeInTheDocument();
  });

  it('lists other KRL stations as coming soon, without repeating a pilot station', () => {
    render(<StationPickerSheet />);
    expect(screen.getByText('Bogor')).toBeInTheDocument();
    expect(screen.getByText('Merak')).toBeInTheDocument();
    expect(screen.getAllByText('Segera hadir').length).toBeGreaterThan(50);
    expect(screen.queryByText('Tebet')).not.toBeInTheDocument();
  });

  it('searches by station name and says when nothing matches', async () => {
    render(<StationPickerSheet />);
    const search = screen.getByRole('searchbox', { name: 'Cari stasiun' });

    await userEvent.type(search, 'serpong');
    expect(screen.getByText('Serpong')).toBeInTheDocument();
    expect(screen.queryByText('Bogor')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Stasiun Tebet/ })).not.toBeInTheDocument();

    await userEvent.clear(search);
    await userEvent.type(search, 'zzz');
    expect(screen.getByText('Stasiun tidak ditemukan.')).toBeInTheDocument();
  });
});
