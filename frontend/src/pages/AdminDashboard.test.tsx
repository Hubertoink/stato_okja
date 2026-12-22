import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { api } from '@/lib/api';
import AdminDashboard from './AdminDashboard';

afterEach(() => vi.restoreAllMocks());

it('shows management counts, live status and only administration shortcuts', async () => {
  const get = vi.spyOn(api, 'get').mockImplementation(async path => {
    if (path === '/health') return { data: { status: 'ok', version: '1.27.6' } };
    if (path === '/auth/public-config') return { data: { twoFactorEnabled: true } };
    if (path === '/audit/overview') return { data: { organizations: 8, users: 54, invited: 3, logins: 128 } };
    throw new Error(path);
  });
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>
    <AdminDashboard />
  </MemoryRouter></QueryClientProvider>);
  expect(await screen.findByText('54')).toBeVisible();
  expect(await screen.findByText('1.27.6')).toBeVisible();
  expect(screen.getAllByRole('link').map(link => link.getAttribute('href'))).toEqual([
    '/admin/users', '/admin/orgs', '/admin/legal', '/admin/audit', '/admin/system-data',
  ]);
  expect(screen.queryByRole('button', { name: 'Aktualisieren' })).not.toBeInTheDocument();
  expect(get).toHaveBeenCalledTimes(3);
});
