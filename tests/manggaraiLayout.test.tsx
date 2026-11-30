import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ManggaraiLayout } from '@/components/facility/ManggaraiLayout';

describe('Manggarai layout', () => {
  it('shows platforms per floor and both exits', async () => {
    render(<ManggaraiLayout />);
    expect(screen.getByRole('img', { name: /Lantai G:.*jalur 1, Lin Cikarang/ })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /jalur 9/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'Lantai 2' }));
    expect(screen.getByRole('img', { name: /Lantai 2: jalur 9, Lin Bogor ke Jakarta Kota/ })).toBeInTheDocument();
    expect(screen.getByText(/Terminal Bus Manggarai/)).toBeInTheDocument();
    expect(screen.getByText(/Plaza Timur Manggarai/)).toBeInTheDocument();
  });
});
