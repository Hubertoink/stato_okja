import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import { useStatisticsMonthCounts } from './useStatisticsOverview';
import { useStatisticsAudienceQueries } from './useStatisticsAudienceQueries';

const state = vi.hoisted(() => ({ scope: 'org-a', ready: false, get: vi.fn() }));
vi.mock('@/lib/api', () => ({ api: { get: state.get } }));
vi.mock('@/lib/orgScope', () => ({
  useOrgScopedQueryState: () => ({ scope: state.scope, scopeKey: state.scope, ready: state.ready }),
}));

it('loads only the active audience and derives year options and empty states within the current organization', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  state.get.mockImplementation(async (path: string) => {
    const years = state.scope === 'org-a' ? ['2025'] : [];
    if (path === '/stats/years') return { data: years };
    if (path === '/stats/overview') return { data: { availableYears: years } };
    if (path === '/stats/team') return { data: [] };
    if (path === '/activities') return { data: { data: [], total: 0 } };
    throw new Error(path);
  });
  type Props = { audience: 'team' | 'visitors'; from?: string };
  const initialProps: Props = { audience: 'team' };
  const { result, rerender, unmount } = renderHook(({ audience, from }: Props) => useStatisticsAudienceQueries({
    audience, statsParams: { from }, activitiesParams: { from }, page: 1, limit: 25,
  }), {
    initialProps,
    wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  const requests = () => state.get.mock.calls.map(([path]) => path).sort();
  expect(requests()).toEqual([]);
  expect(result.current.firstActivity).toBe(false);

  state.ready = true;
  rerender(initialProps);
  await waitFor(() => expect(result.current.activityYears).toEqual(['2025']));
  expect(result.current.firstActivity).toBe(false);
  expect(requests()).toEqual(['/stats/team', '/stats/years']);
  state.get.mockClear();
  rerender({ audience: 'team', from: '2026-01-01' });
  await waitFor(() => expect(result.current.teamQuery.isSuccess).toBe(true));
  expect(requests()).toEqual(['/stats/team']);

  state.get.mockClear();
  rerender({ audience: 'visitors' });
  await waitFor(() => expect(result.current.activitiesPageQ.isSuccess && result.current.overviewQ.isSuccess).toBe(true));
  expect(result.current.activityYears).toEqual(['2025']);
  expect(requests()).toEqual(['/activities', '/stats/overview']);
  state.get.mockClear();
  await act(async () => { await client.invalidateQueries(); });
  expect(requests()).toEqual(['/activities', '/stats/overview']);

  state.scope = 'org-b';
  state.get.mockClear();
  rerender({ audience: 'team' });
  expect(result.current.activityYears).toEqual([]);
  expect(result.current.firstActivity).toBe(false);
  await waitFor(() => expect(result.current.firstActivity).toBe(true));
  expect(requests()).toEqual(['/stats/team', '/stats/years']);
  state.scope = 'org-a';
  rerender({ audience: 'visitors' });
  await waitFor(() => expect(result.current.activityYears).toEqual(['2025']));
  state.scope = 'org-b';
  rerender({ audience: 'visitors' });
  expect(result.current.activityYears).toEqual([]);
  expect(result.current.activitiesPageQ.data).toBeUndefined();
  await waitFor(() => expect(result.current.firstActivity).toBe(true));
  unmount();
  client.clear();
});

it('counts member assignments across the whole year and restores the overall totals on reset', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  state.scope = 'org-a';
  state.ready = true;
  state.get.mockReset().mockImplementation(async (_path, { params }) => ({
    data: [{ date: '2026-01-03', activityCount: params.staffId === 'anna' ? 2 : params.staffId === 'max' ? 3 : 9 }],
  }));
  const { result, rerender, unmount } = renderHook((member: string) => useStatisticsMonthCounts(
    { from: '2026-01-01', to: '2026-01-31', type: 'event', weekdays: [1, 2] }, state.scope, '2026', true, { staffId: member || undefined },
  ), {
    initialProps: 'anna',
    wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  await waitFor(() => expect(result.current.data).toEqual([{ date: '2026-01-03', activityCount: 2 }]));
  expect(state.get).toHaveBeenCalledWith('/stats/participants-timeseries', expect.objectContaining({ params: expect.objectContaining({
    from: '2026-01-01', to: '2026-12-31', type: 'event', weekdays: '1,2', team: true, staffId: 'anna',
  }) }));
  rerender('max');
  await waitFor(() => expect(result.current.data).toEqual([{ date: '2026-01-03', activityCount: 3 }]));
  rerender('');
  await waitFor(() => expect(result.current.data).toEqual([{ date: '2026-01-03', activityCount: 9 }]));
  unmount();
  client.clear();
});

it('counts only activities with a recording for the selected visitor feature in the month picker', async () => {
  const client = new QueryClient();
  state.get.mockReset().mockImplementation(async (_path, { params }) => ({
    data: { months: [{ month: '2026-02', activities: 12, recordedActivities: params.featureId === 'first' ? 5 : 2, recorded: 20 }] },
  }));
  const { result, rerender, unmount } = renderHook((id: string) =>
    useStatisticsMonthCounts({ type: 'event' }, 'org-a', '2026', true, undefined, id), {
    initialProps: 'first',
    wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  await waitFor(() => expect(result.current.data?.[0]).toMatchObject({ date: '2026-02-01', activityCount: 5 }));
  expect(state.get).toHaveBeenCalledWith('/stats/visitor-features', expect.objectContaining({ params: expect.objectContaining({
    from: '2026-01-01', to: '2026-12-31', type: 'event', featureId: 'first',
  }) }));
  rerender('second');
  await waitFor(() => expect(result.current.data?.[0].activityCount).toBe(2));
  unmount();
  client.clear();
});
