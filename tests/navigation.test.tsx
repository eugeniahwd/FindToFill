import React from 'react';
import { render, screen } from '@testing-library/react';
import { BottomNav } from '@/components/layout/BottomNav';
import { ChatbotFab } from '@/components/layout/ChatbotFab';

let mockPathname = '/';
jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

describe('BottomNav', () => {
  it('shows Home, Facilities, Log, and Profile (no Chatbot item)', () => {
    mockPathname = '/';
    render(<BottomNav />);
    const labels = screen.getAllByRole('link').map((link) => link.textContent);
    expect(labels).toEqual(['Beranda', 'Fasilitas', 'Log', 'Profil']);
  });

  it('marks Log active on the community page', () => {
    mockPathname = '/community';
    render(<BottomNav />);
    const log = screen.getByRole('link', { name: 'Log' });
    expect(log).toHaveAttribute('aria-current', 'page');
    expect(log).toHaveAttribute('href', '/community');
    expect(screen.getByRole('link', { name: 'Beranda' })).not.toHaveAttribute('aria-current');
  });

  it('is hidden on the report form', () => {
    mockPathname = '/report/abc';
    const { container } = render(<BottomNav />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('ChatbotFab', () => {
  it.each(['/', '/facilities', '/profile', '/community', '/stations/xyz', '/report/abc'])(
    'is shown on %s',
    (path) => {
      mockPathname = path;
      render(<ChatbotFab />);
      expect(screen.getByRole('link', { name: 'Tanya AI, buka asisten' })).toHaveAttribute('href', '/chatbot');
    },
  );

  it('is hidden on the chatbot page itself', () => {
    mockPathname = '/chatbot';
    const { container } = render(<ChatbotFab />);
    expect(container).toBeEmptyDOMElement();
  });
});
