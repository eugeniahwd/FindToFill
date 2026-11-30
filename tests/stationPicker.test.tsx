import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StationPickerSheet } from '@/components/layout/StationPickerSheet';
import { useLocation } from '@/context/LocationContext';
import { withExampleStations } from '@/lib/mock/exampleStations';
import { KRL_STATION_LINES } from '@/lib/mock/krlStations';
import { stationService } from '@/lib/services/stationService';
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
const all = withExampleStations([tebet]);
const selectStation = jest.fn();

beforeEach(() => {
  selectStation.mockReset();
  jest.mocked(useLocation).mockReturnValue({
    allStations: all,
    selectedStation: tebet,
    selectStation,
    showStationPicker: true,
    setShowStationPicker: jest.fn(),
  } as unknown as ReturnType<typeof useLocation>);
});

describe('example stations', () => {
  it('has one station per name with coordinates in the KRL area, database ones kept', () => {
    const names = new Set(KRL_STATION_LINES.flatMap((l) => l.stations));
    expect(all).toHaveLength(names.size);
    expect(all.find((s) => s.name === 'Tebet')?.id).toBe('st-tebet');
    for (const s of all) {
      expect(s.latitude).toBeGreaterThan(-6.75);
      expect(s.latitude).toBeLessThan(-5.9);
      expect(s.longitude).toBeGreaterThan(105.9);
      expect(s.longitude).toBeLessThan(107.25);
    }
  });

  it('serves example facilities without calling the API or inventing a status', async () => {
    const bogor = all.find((s) => s.name === 'Bogor')!;
    const facilities = await stationService.getStationFacilities(bogor.id);
    expect(facilities.map((f) => f.currentStatus)).toEqual(['unknown', 'unknown']);
    expect(await stationService.getStationById(bogor.id)).toEqual(bogor);
    expect(await stationService.getFacilityById(facilities[0].id)).toMatchObject({ id: facilities[0].id });
  });
});

describe('station picker', () => {
  it('lets any station be chosen, grouped by line', async () => {
    render(<StationPickerSheet />);
    const merak = screen.getByRole('region', { name: 'Lin Merak' });
    await userEvent.click(within(merak).getByRole('button', { name: /Stasiun Serang/ }));
    expect(selectStation).toHaveBeenCalledWith(expect.objectContaining({ name: 'Serang' }));
  });

  it('searches by station name and says when nothing matches', async () => {
    render(<StationPickerSheet />);
    const search = screen.getByRole('searchbox', { name: 'Cari stasiun' });

    await userEvent.type(search, 'serpong');
    expect(screen.getByRole('button', { name: /Stasiun Serpong/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Stasiun Tebet/ })).not.toBeInTheDocument();

    await userEvent.clear(search);
    await userEvent.type(search, 'zzz');
    expect(screen.getByText('Stasiun tidak ditemukan.')).toBeInTheDocument();
  });
});
