import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProfilePage from '@/app/profile/page';
import { reportService } from '@/lib/services/reportService';

const mockAuth = {
  user: { id: 'u-1', displayName: 'Penguji', email: 'penguji@example.com', role: 'user' },
  isGuest: false,
  logout: jest.fn(),
};

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/context/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('@/context/ToastContext', () => ({ useToast: () => ({ showToast: jest.fn() }) }));
jest.mock('@/lib/services/stationService', () => ({ stationService: { getFacilityById: jest.fn() } }));
jest.mock('@/lib/services/reportService', () => ({ reportService: { getMyReports: jest.fn() } }));

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.mocked(reportService.getMyReports).mockReset().mockResolvedValue([]);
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
