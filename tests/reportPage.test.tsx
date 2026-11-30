import React, { Suspense } from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ReportPage from '@/app/report/[facilityId]/page';
import { stationService } from '@/lib/services/stationService';
import type { FacilityWithStatus } from '@/lib/types';

const mockAuth: { user: { id: string } | null; isLoading: boolean; requireAuth: jest.Mock } = {
  user: { id: 'user-1' },
  isLoading: false,
  requireAuth: jest.fn(),
};
const mockToast = { showToast: jest.fn() };
const mockRouter = { back: jest.fn(), push: jest.fn() };

jest.mock('next/navigation', () => ({ useRouter: () => mockRouter }));
jest.mock('@/context/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('@/context/ToastContext', () => ({ useToast: () => mockToast }));
jest.mock('@/components/common/PhotoUploader', () => ({ PhotoUploader: () => null }));
jest.mock('@/lib/services/reportService', () => ({ reportService: { createReport: jest.fn() } }));
jest.mock('@/lib/services/stationService', () => ({
  stationService: { getFacilityById: jest.fn() },
}));

const getFacility = jest.mocked(stationService.getFacilityById);
const facility = { id: 'f-1', name: 'Dispenser Gate A', type: 'water' } as FacilityWithStatus;

async function renderPage() {
  const params = Promise.resolve({ facilityId: 'f-1' });
  await act(async () => {
    render(
      <Suspense fallback={null}>
        <ReportPage params={params} />
      </Suspense>,
    );
  });
}

describe('report page loading', () => {
  beforeEach(() => {
    getFacility.mockReset();
    mockRouter.push.mockReset();
    mockAuth.requireAuth.mockReset();
    mockAuth.user = { id: 'user-1' };
    mockAuth.isLoading = false;
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('does not send to login while the session is still being checked', async () => {
    mockAuth.user = null;
    mockAuth.isLoading = true;
    await renderPage();
    expect(mockAuth.requireAuth).not.toHaveBeenCalled();
    expect(screen.getByText('Memuat formulir laporan...')).toBeInTheDocument();
  });

  it('sends a guest to login once the session check is done', async () => {
    mockAuth.user = null;
    await renderPage();
    expect(mockAuth.requireAuth).toHaveBeenCalledWith('/report/f-1');
  });

  it('shows the form once the facility loads', async () => {
    getFacility.mockResolvedValue(facility);
    await renderPage();
    expect(await screen.findByText('Dispenser Gate A')).toBeInTheDocument();
  });

  it('says the facility was not found and offers a way out', async () => {
    getFacility.mockResolvedValue(null);
    await renderPage();
    expect(await screen.findByText('Fasilitas Tidak Ditemukan')).toBeInTheDocument();
    expect(screen.queryByText('Memuat formulir laporan...')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Lihat Fasilitas' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/facilities');
  });

  it('shows a load error, not "not found", and can retry', async () => {
    getFacility.mockRejectedValueOnce(new Error('offline'));
    getFacility.mockResolvedValue(facility);
    await renderPage();
    expect(await screen.findByText('Gagal Memuat Formulir')).toBeInTheDocument();
    expect(screen.queryByText('Fasilitas Tidak Ditemukan')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByText('Dispenser Gate A')).toBeInTheDocument();
  });
});
