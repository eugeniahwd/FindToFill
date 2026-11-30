import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FacilitiesPage from '@/app/facilities/page';
import { useLocation } from '@/context/LocationContext';
import { reviewService } from '@/lib/services/reviewService';
import { stationService } from '@/lib/services/stationService';
import type { FacilityWithStatus, Station } from '@/lib/types';

jest.mock('@/context/LocationContext', () => ({ useLocation: jest.fn() }));
jest.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: null, requireAuth: jest.fn(() => true) }) }));
jest.mock('@/context/ToastContext', () => ({ useToast: () => ({ showToast: jest.fn() }) }));
jest.mock('@/lib/services/communityService', () => ({ communityService: {} }));
jest.mock('@/lib/services/reviewService', () => ({
  reviewService: { getStationReviews: jest.fn(() => Promise.resolve([])) },
}));
jest.mock('@/lib/services/stationService', () => ({
  stationService: { getStationFacilities: jest.fn() },
}));
jest.mock('@/components/facility/FacilityCard', () => ({
  FacilityCard: ({ facility }: { facility: FacilityWithStatus }) => <article>{facility.name}</article>,
}));

const station: Station = {
  id: 'id-tebet',
  name: 'Tebet',
  lines: ['Bogor Line'],
  latitude: -6.22664,
  longitude: 106.85827,
  isPilot: true,
};

const facility = (name: string, type: 'water' | 'charging', distanceMeters: number) =>
  ({ id: name, name, type, distanceMeters, currentStatus: 'available' }) as FacilityWithStatus;

const getFacilities = jest.mocked(stationService.getStationFacilities);

describe('facilities page', () => {
  beforeEach(() => {
    getFacilities.mockReset();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(useLocation).mockReturnValue({
      coords: null,
      isLocating: false,
      locationError: null,
      stations: [station],
      allStations: [station],
      detectedStation: station,
      selectedStation: station,
      selectStation: jest.fn(),
      isStationPickedManually: false,
      isFarFromPilotStations: false,
      distanceToSelectedStationM: null,
      showStationPicker: false,
      setShowStationPicker: jest.fn(),
      requestLocation: jest.fn(),
    });
  });

  it('lists the facilities nearest first', async () => {
    getFacilities.mockResolvedValue([facility('Jauh', 'water', 90), facility('Dekat', 'charging', 10)]);
    render(<FacilitiesPage />);
    const cards = await screen.findAllByRole('article');
    expect(cards.map((c) => c.textContent)).toEqual(['Dekat', 'Jauh']);
  });

  it('shows a loading state before the data arrives', () => {
    getFacilities.mockReturnValue(new Promise(() => {}));
    render(<FacilitiesPage />);
    expect(screen.getByRole('status', { name: 'Memuat fasilitas' })).toBeInTheDocument();
  });

  it('shows an error, not an empty list, and can retry', async () => {
    getFacilities.mockRejectedValueOnce(new Error('offline'));
    getFacilities.mockResolvedValue([facility('Dispenser', 'water', 10)]);
    render(<FacilitiesPage />);
    expect(await screen.findByText('Gagal Memuat Fasilitas')).toBeInTheDocument();
    expect(screen.queryByText('Belum Ada Fasilitas')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByText('Dispenser')).toBeInTheDocument();
  });

  it('shows an empty state when the station has no facilities', async () => {
    getFacilities.mockResolvedValue([]);
    render(<FacilitiesPage />);
    expect(await screen.findByText('Belum Ada Fasilitas')).toBeInTheDocument();
  });

  it('lets the user clear a filter that matches nothing', async () => {
    getFacilities.mockResolvedValue([facility('Dispenser', 'water', 10)]);
    render(<FacilitiesPage />);
    await screen.findByText('Dispenser');

    await userEvent.click(screen.getByRole('button', { name: 'Filter' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Isi Daya' }));
    expect(screen.getByText('Tidak Ada yang Cocok')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Hapus filter' }));
    expect(screen.getByText('Dispenser')).toBeInTheDocument();
  });

  it('keeps the options behind one filter button that shows the active choice', async () => {
    getFacilities.mockResolvedValue([facility('Dispenser', 'water', 10), facility('Colokan', 'charging', 20)]);
    render(<FacilitiesPage />);
    await screen.findByText('Dispenser');
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();

    const button = screen.getByRole('button', { name: 'Filter' });
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(screen.getByRole('radio', { name: 'Air Minum' }));

    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Filter: Air Minum' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Colokan')).not.toBeInTheDocument();
  });

  it('closes the options with Escape', async () => {
    getFacilities.mockResolvedValue([]);
    render(<FacilitiesPage />);
    await userEvent.click(screen.getByRole('button', { name: 'Filter' }));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('shows a clearly labelled example layout and asks which facility to report', async () => {
    getFacilities.mockResolvedValue([facility('Dispenser', 'water', 10), facility('Colokan', 'charging', 20)]);
    render(<FacilitiesPage />);
    expect(await screen.findByText(/Contoh, bukan denah asli/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Laporkan Kondisi Fasilitas' }));
    expect(screen.getByRole('link', { name: /Colokan/ })).toHaveAttribute('href', '/report/Colokan');
  });

  it('selects the station named in the link', async () => {
    getFacilities.mockResolvedValue([]);
    window.history.pushState({}, '', '/facilities?station=id-tebet');
    render(<FacilitiesPage />);
    await screen.findByText('Belum Ada Fasilitas');
    expect(jest.mocked(useLocation)().selectStation).toHaveBeenCalledWith(station);
    window.history.pushState({}, '', '/');
  });

  it('lists reviews from other passengers below the facilities', async () => {
    getFacilities.mockResolvedValue([facility('Dispenser', 'water', 10)]);
    jest.mocked(reviewService.getStationReviews).mockResolvedValueOnce([
      { id: 'r-1', userId: 'lain', rating: 5, comment: 'Airnya dingin', createdAt: '2026-11-29T00:00:00Z' },
    ] as never);
    render(<FacilitiesPage />);
    const review = await screen.findByText(/Airnya dingin/);
    const card = screen.getByText('Dispenser');
    expect(card.compareDocumentPosition(review) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ubah Ulasan' })).not.toBeInTheDocument();
  });
});
