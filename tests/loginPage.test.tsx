import { render, screen } from '@testing-library/react';
import LoginPage from '@/app/login/page';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ login: jest.fn(), register: jest.fn(), continueAsGuest: jest.fn() }),
}));
jest.mock('@/context/ToastContext', () => ({ useToast: () => ({ showToast: jest.fn() }) }));

describe('Login page', () => {
  it('offers login, register, and guest access', () => {
    render(<LoginPage />);

    expect(screen.getByRole('button', { name: 'Masuk Sekarang' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Daftar Akun' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lanjut sebagai Tamu' })).toBeInTheDocument();
  });

  it('has no one-tap demo accounts', () => {
    render(<LoginPage />);

    expect(screen.queryByRole('button', { name: /demo/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/akses cepat demo/i)).not.toBeInTheDocument();
  });
});
