import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '@/components/ui/Button';
import { loadActivitiesFilters, saveActivitiesFilters } from './activitiesFilterStorage';
import { loadLogbookFilters, saveLogbookFilters } from './logbookFilterStorage';
import { loadProjectsFilters, saveProjectsFilters } from './projectsFilterStorage';
import { loadStatisticsViewPreferences, saveStatisticsViewPreferences } from './statisticsViewPreferences';
import { CALENDAR_CURSOR_STORAGE_KEY } from './calendarSessionState';
import { getActivityListPosition, saveActivityListPosition } from './activityListPosition';
import { api } from './api';
import { AuthProvider, useAuth, type AuthUser } from './auth';
import { storeAuthToken } from './authStorage';
import { OrgScopeProvider, useOrgScope } from './orgScope';

const account: AuthUser = {
  id: 'account', email: 'test@example.org', name: 'Test', role: 'user', orgId: 'home',
  memberships: [
    { orgId: 'home', orgName: 'Home', role: 'user' },
    { orgId: 'second', orgName: 'Second', role: 'editor' },
  ],
};

function ScopedChild({ record }: { record: (org: unknown, role: unknown) => void }) {
  const { scope, setScope } = useOrgScope();
  const { user } = useAuth();
  useEffect(() => {
    if (user) record(api.defaults.headers.common['X-Org-Scope'], user.role);
  }, [scope, user, record]);
  if (!user) return null;
  return <Button onClick={() => setScope(scope === 'home' ? 'second' : 'home')}>{scope}</Button>;
}

describe('tenant scope at session bootstrap', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    delete api.defaults.headers.common['X-Org-Scope'];
  });

  it('discards stored tenant scope and refuses switches for a superadmin', async () => {
    const record = vi.fn();
    storeAuthToken('example-session');
    localStorage.setItem('x_org_scope:account', 'second');
    vi.spyOn(api, 'get').mockResolvedValue({ data: { ...account, role: 'superadmin' } });
    render(<QueryClientProvider client={new QueryClient()}><AuthProvider><OrgScopeProvider>
      <ScopedChild record={record} />
    </OrgScopeProvider></AuthProvider></QueryClientProvider>);
    await waitFor(() => expect(record).toHaveBeenNthCalledWith(1, 'null', 'superadmin'));
    fireEvent.click(screen.getByRole('button'));
    expect(record).toHaveBeenLastCalledWith('null', 'superadmin');
    expect(localStorage.getItem('x_org_scope:account')).toBe('null');
  });

  it.each([
    [null, 'home', 'user'],
    ['revoked', 'home', 'user'],
    ['second', 'second', 'editor'],
  ])('restores a signed-in session with stored selection %s before mounting tenant data', async (stored, expectedScope, expectedRole) => {
    const record = vi.fn();
    storeAuthToken('example-session');
    if (stored) localStorage.setItem('x_org_scope:account', stored);
    const profile = vi.spyOn(api, 'get').mockResolvedValue({ data: account });
    render(<QueryClientProvider client={new QueryClient()}><AuthProvider><OrgScopeProvider>
      <ScopedChild record={record} />
    </OrgScopeProvider></AuthProvider></QueryClientProvider>);

    await screen.findByRole('button', { name: expectedScope! });
    expect(profile).toHaveBeenCalledWith('/auth/me');
    await waitFor(() => expect(record).toHaveBeenNthCalledWith(1, expectedScope, expectedRole));
    if (expectedScope === 'home') {
      fireEvent.click(screen.getByRole('button'));
      await waitFor(() => expect(record).toHaveBeenLastCalledWith('second', 'editor'));
    }
  });

  it('ignores a late profile read and cancels only the departing tenant queries', async () => {
    storeAuthToken('example-session');
    const record = vi.fn();
    const qc = new QueryClient();
    const profile = vi.spyOn(api, 'get').mockResolvedValue({ data: account });
    render(<QueryClientProvider client={qc}><AuthProvider><OrgScopeProvider>
      <ScopedChild record={record} />
    </OrgScopeProvider></AuthProvider></QueryClientProvider>);
    const button = await screen.findByRole('button', { name: 'home' });
    const slowRead = new Promise<never>(() => {});
    const old = ['activities', 'home'];
    const global = ['public-config'];
    const target = ['projects', 'second'];
    qc.setQueryData(target, []);
    void qc.prefetchQuery({ queryKey: old, queryFn: () => slowRead });
    void qc.prefetchQuery({ queryKey: global, queryFn: () => slowRead });
    let resolve!: (value: { data: AuthUser }) => void;
    profile.mockReturnValueOnce(new Promise(done => { resolve = done; }));
    fireEvent.focus(window);
    fireEvent(document, new Event('visibilitychange'));
    expect(profile).toHaveBeenCalledTimes(2);
    fireEvent.click(button);
    await screen.findByRole('button', { name: 'second' });
    expect(qc.getQueryState(old)?.fetchStatus).toBe('idle');
    expect(qc.getQueryState(global)?.fetchStatus).toBe('fetching');
    expect(qc.getQueryState(target)?.isInvalidated).toBe(true);
    await act(async () => resolve({ data: account }));
    expect(record).toHaveBeenLastCalledWith('second', 'editor');
    expect(localStorage.getItem('x_org_scope:account')).toBe('second');
    qc.clear();
  });

  it('resets filters, page and cursor in both directions while keeping table view', async () => {
    storeAuthToken('example-session');
    vi.spyOn(api, 'get').mockResolvedValue({ data: account });
    render(<QueryClientProvider client={new QueryClient()}><AuthProvider><OrgScopeProvider>
      <ScopedChild record={vi.fn()} />
    </OrgScopeProvider></AuthProvider></QueryClientProvider>);
    await screen.findByRole('button', { name: 'home' });
    for (const name of ['second', 'home']) {
      saveActivitiesFilters({ search: 'old', order: 'asc', advanced: { projectIds: ['p'], visitorFeatureIds: ['v'] } });
      saveActivityListPosition('key', 4);
      saveProjectsFilters({ types: ['event'], staffNames: ['staff'], categoryIds: ['c'], showArchived: true });
      saveLogbookFilters({ search: 'old', advanced: { projectId: 'p' }, tableView: true });
      saveStatisticsViewPreferences({ projectId: 'p', selectedYear: '2021' });
      sessionStorage.setItem(CALENDAR_CURSOR_STORAGE_KEY, '2021-01-03');
      expect(loadActivitiesFilters().search).toBe('old');
      fireEvent.click(screen.getByRole('button'));
      await screen.findByRole('button', { name });
      expect(loadActivitiesFilters()).toEqual({ search: '', order: 'desc', advanced: {} });
      expect(getActivityListPosition('key')).toBeUndefined();
      expect(loadProjectsFilters()).toEqual({ types: [], staffNames: [], categoryIds: [], showArchived: false });
      expect(loadLogbookFilters()).toEqual({ search: '', advanced: {}, tableView: true });
      expect(loadStatisticsViewPreferences().projectId).toBeUndefined();
      expect(loadStatisticsViewPreferences().selectedYear).toBeUndefined();
      expect(sessionStorage.getItem(CALENDAR_CURSOR_STORAGE_KEY)).toBeNull();
    }
  });
});
