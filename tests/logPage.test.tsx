import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CommunityPage from '@/app/community/page';
import { useLocation } from '@/context/LocationContext';
import { withExampleStations } from '@/lib/mock/exampleStations';
import { communityService } from '@/lib/services/communityService';
import { reviewService } from '@/lib/services/reviewService';
import type { Station } from '@/lib/types';

const mockAuth: { user: { id: string } | null; requireAuth: jest.Mock } = { user: null, requireAuth: jest.fn(() => true) };

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/context/LocationContext', () => ({ useLocation: jest.fn() }));
jest.mock('@/context/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('@/context/ToastContext', () => ({ useToast: () => ({ showToast: jest.fn() }) }));
jest.mock('@/lib/services/communityService', () => ({
  communityService: { getFavorites: jest.fn(), getUserStamps: jest.fn() },
}));
jest.mock('@/lib/services/reviewService', () => ({ reviewService: { getStationReviews: jest.fn() } }));
jest.mock('@/lib/services/stationService', () => ({
  stationService: {
    getStationById: jest.fn(() => Promise.resolve({ id: 'st-tebet', name: 'Tebet' })),
    getStationFacilities: jest.fn(() => Promise.resolve([])),
  },
}));

const tebet = { id: 'st-tebet', name: 'Tebet', lines: ['Bogor Line'] } as Station;
const stations = [tebet];
const allStations = withExampleStations(stations);
const user = { id: 'u-1' };

async function renderLog() {
  render(<CommunityPage />);
  await act(async () => {});
}

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockAuth.user = user;
  jest.mocked(useLocation).mockReturnValue({ stations, allStations } as ReturnType<typeof useLocation>);
  jest.mocked(communityService.getFavorites).mockReset().mockResolvedValue([]);
  jest.mocked(communityService.getUserStamps).mockReset().mockResolvedValue([]);
  jest.mocked(reviewService.getStationReviews).mockReset().mockResolvedValue([]);
});

describe('log page', () => {
  it('groups my reviews by line and says which lines have none', async () => {
    jest.mocked(reviewService.getStationReviews).mockResolvedValue([
      { id: 'r-1', userId: 'u-1', rating: 4, comment: 'Airnya segar', createdAt: '2026-11-29T00:00:00Z' },
      { id: 'r-2', userId: 'orang-lain', rating: 1, comment: 'Bukan punyaku', createdAt: '2026-11-29T00:00:00Z' },
    ] as never);
    await renderLog();

    const bogor = screen.getByRole('region', { name: 'Lin Bogor' });
    expect(within(bogor).getByText(/Airnya segar/)).toBeInTheDocument();
    expect(screen.queryByText(/Bukan punyaku/)).not.toBeInTheDocument();
    const merak = screen.getByRole('region', { name: 'Lin Merak' });
    expect(within(merak).getByText('Kamu belum memberikan ulasan di stasiun line ini.')).toBeInTheDocument();
  });

  it('shows every station on the stamp tab, with no station chooser', async () => {
    jest.mocked(communityService.getUserStamps).mockResolvedValue([{ stationId: 'st-tebet' }] as never);
    await renderLog();
    await userEvent.click(screen.getByRole('tab', { name: 'Peta Stempel' }));

    expect(screen.getByText(new RegExp(`1 dari ${allStations.length} stasiun`))).toBeInTheDocument();
    expect(screen.getByText('Serang')).toBeInTheDocument();
    expect(screen.getAllByText('sudah distempel')).toHaveLength(1);
    const stamped = screen.getByText('sudah distempel').closest('button')!;
    expect(stamped.querySelector('[data-part="badge"]')).toHaveAttribute('fill', '#FFD233');
    expect(stamped.querySelector('[data-part="ribbon"]')).toHaveAttribute('fill', '#E30A16');
    expect(screen.queryByRole('button', { name: 'Ganti stasiun' })).not.toBeInTheDocument();
  });

  it('lets a tap add and remove a stamp, and remembers it', async () => {
    window.localStorage.clear();
    await renderLog();
    await userEvent.click(screen.getByRole('tab', { name: 'Peta Stempel' }));
    const serang = screen.getByRole('button', { name: /Serang/ });

    await userEvent.click(serang);
    expect(serang).toHaveAttribute('aria-pressed', 'true');
    expect(serang.querySelector('[data-animation]')).toHaveAttribute('data-animation', 'in');
    expect(serang.querySelectorAll('.stamp-sparkle')).toHaveLength(6);
    expect(window.localStorage.getItem('findtofill.stamps.u-1')).toBe('["Serang"]');

    await userEvent.click(serang);
    expect(serang).toHaveAttribute('aria-pressed', 'false');
    expect(serang.querySelector('[data-animation]')).toHaveAttribute('data-animation', 'out');
    expect(serang.querySelectorAll('.stamp-sparkle')).toHaveLength(0);
  });

  it.each(['favorite', 'review'])('stamps a station automatically from a %s', async (source) => {
    window.localStorage.clear();
    if (source === 'favorite') jest.mocked(communityService.getFavorites).mockResolvedValue(['st-tebet']);
    else {
      jest.mocked(reviewService.getStationReviews).mockResolvedValue([
        { id: 'r-1', userId: 'u-1', rating: 4, comment: 'ok', createdAt: '2026-11-29T00:00:00Z' },
      ] as never);
    }
    await renderLog();
    await userEvent.click(screen.getByRole('tab', { name: 'Peta Stempel' }));
    const stamped = screen.getByRole('button', { pressed: true });
    expect(stamped).toHaveTextContent('Tebet');
    await userEvent.click(stamped);
    expect(stamped).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows a load error, not "no reviews"', async () => {
    jest.mocked(reviewService.getStationReviews).mockRejectedValue(new Error('offline'));
    await renderLog();
    expect(screen.getByText('Gagal Memuat Data Kamu')).toBeInTheDocument();
    expect(screen.queryByText(/belum memberikan ulasan/)).not.toBeInTheDocument();
  });

  it('asks a guest to sign in for reviews', async () => {
    mockAuth.user = null;
    await renderLog();
    expect(screen.getByText('Masuk untuk Melihat Ulasanmu')).toBeInTheDocument();
  });
});
