import React, { Suspense } from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StationDetailPage from '@/app/stations/[id]/page';
import CommunityPage from '@/app/community/page';
import ProfilePage from '@/app/profile/page';
import { stationService } from '@/lib/services/stationService';
import { reviewService } from '@/lib/services/reviewService';
import { communityService } from '@/lib/services/communityService';
import { reportService } from '@/lib/services/reportService';
import type { FacilityWithStatus, Station } from '@/lib/types';

const station: Station = {
  id: 'st-1',
  name: 'Tebet',
  lines: ['Bogor Line'],
  latitude: -6.22664,
  longitude: 106.85827,
  isPilot: true,
};
const mockLocation = { coords: null, stations: [] as Station[] };
const mockAuth = {
  user: { id: 'u-1', displayName: 'Penguji', email: 'penguji@example.com', role: 'user' },
  isGuest: false,
  requireAuth: jest.fn(() => true),
  logout: jest.fn(),
};
const mockToast = { showToast: jest.fn() };
const mockRouter = { back: jest.fn(), push: jest.fn() };

jest.mock('next/navigation', () => ({ useRouter: () => mockRouter }));
jest.mock('@/context/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('@/context/ToastContext', () => ({ useToast: () => mockToast }));
jest.mock('@/context/LocationContext', () => ({ useLocation: () => mockLocation }));
jest.mock('@/components/facility/FacilityCard', () => ({ FacilityCard: () => null }));
jest.mock('@/lib/services/stationService', () => ({
  stationService: { getStationById: jest.fn(), getStationFacilities: jest.fn(), getFacilityById: jest.fn() },
}));
jest.mock('@/lib/services/reviewService', () => ({ reviewService: { getStationReviews: jest.fn() } }));
jest.mock('@/lib/services/communityService', () => ({
  communityService: { getFavorites: jest.fn(), getUserStamps: jest.fn(), setFavorite: jest.fn() },
}));
jest.mock('@/lib/services/reportService', () => ({ reportService: { getMyReports: jest.fn() } }));

const facilities = [
  { id: 'f-1', name: 'Dispenser Gate A', type: 'water' },
  { id: 'f-2', name: 'Charging Peron 1', type: 'charging' },
] as FacilityWithStatus[];

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockLocation.stations = [station];
  jest.mocked(stationService.getStationById).mockReset().mockResolvedValue(station);
  jest.mocked(stationService.getStationFacilities).mockReset().mockResolvedValue(facilities);
  jest.mocked(reviewService.getStationReviews).mockReset().mockResolvedValue([]);
  jest.mocked(communityService.getFavorites).mockReset().mockResolvedValue([]);
  jest.mocked(communityService.getUserStamps).mockReset().mockResolvedValue([]);
  jest.mocked(reportService.getMyReports).mockReset().mockResolvedValue([]);
});

async function renderStation() {
  const params = Promise.resolve({ id: 'st-1' });
  await act(async () => {
    render(
      <Suspense fallback={null}>
        <StationDetailPage params={params} />
      </Suspense>,
    );
  });
}

describe('station detail', () => {
  it('lets the user choose which facility to report', async () => {
    await renderStation();
    await userEvent.click(await screen.findByRole('button', { name: 'Laporkan Kondisi Fasilitas' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('link', { name: /Dispenser Gate A/ })).toHaveAttribute('href', '/report/f-1');
    expect(within(dialog).getByRole('link', { name: /Charging Peron 1/ })).toHaveAttribute('href', '/report/f-2');
  });

  it('shows a load error, not "not found", and can retry', async () => {
    jest.mocked(stationService.getStationById).mockRejectedValueOnce(new Error('offline'));
    await renderStation();
    expect(await screen.findByText('Gagal Memuat Stasiun')).toBeInTheDocument();
    expect(screen.queryByText('Stasiun Tidak Ditemukan')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByRole('heading', { name: 'Stasiun Tebet' })).toBeInTheDocument();
  });
});

describe('community page', () => {
  it('"Jelajahi Stasiun" offers a way into a station page', async () => {
    render(<CommunityPage />);
    await userEvent.click(screen.getByRole('tab', { name: 'Favorit' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Jelajahi Stasiun' }));
    expect(within(screen.getByRole('dialog')).getByRole('link', { name: 'Stasiun Tebet' })).toHaveAttribute(
      'href',
      '/stations/st-1',
    );
  });

  it('shows a review load error, not "no reviews", and can retry', async () => {
    jest.mocked(reviewService.getStationReviews).mockRejectedValueOnce(new Error('offline'));
    render(<CommunityPage />);
    expect(await screen.findByText('Gagal Memuat Ulasan')).toBeInTheDocument();
    expect(screen.queryByText('Belum Ada Ulasan')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByText('Belum Ada Ulasan')).toBeInTheDocument();
  });

  it.each(['Favorit', 'Peta Stempel'])('shows a load error on the %s tab', async (tab) => {
    jest.mocked(communityService.getFavorites).mockRejectedValue(new Error('offline'));
    render(<CommunityPage />);
    await userEvent.click(screen.getByRole('tab', { name: tab }));
    expect(await screen.findByText('Gagal Memuat Data Kamu')).toBeInTheDocument();
    expect(screen.queryByText('Belum Ada Stasiun Favorit')).not.toBeInTheDocument();
    expect(screen.queryByText('Koleksi Stempel Stasiun')).not.toBeInTheDocument();
  });
});

describe('profile page', () => {
  it('shows a load error, not "no reports", and can retry', async () => {
    jest.mocked(reportService.getMyReports).mockRejectedValueOnce(new Error('offline'));
    render(<ProfilePage />);
    expect(await screen.findByText('Gagal Memuat Riwayat')).toBeInTheDocument();
    expect(screen.queryByText('Belum ada laporan yang kamu kirim.')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByText('Belum ada laporan yang kamu kirim.')).toBeInTheDocument();
  });
});
