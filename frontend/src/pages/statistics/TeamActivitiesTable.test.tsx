import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { TeamActivitiesTable } from './TeamActivitiesTable';
import { fetchAllActivities, useActivitiesPaged } from '@/lib/activities';

vi.mock('@/lib/activities', () => ({
  fetchAllActivities: vi.fn(async () => [{ id: 'all-pages' }]),
  useActivitiesPaged: vi.fn(() => ({
    data: {
      total: 1,
      data: [
        {
          id: 'activity',
          date: '2026-11-02',
          type: 'event',
          durationMinutes: 120,
          executionStatus: 'completed',
          staff: [{ id: 'anna', name: 'Anna' }, { id: 'max', name: 'Max' }],
          staffTimes: [{ staffId: 'anna', minutes: 45 }],
        },
      ],
    },
    isPending: false,
    isError: false,
  })),
}));

it('lists shared activities once for all members and links the date to the detail page', () => {
  function Destination() {
    const location = useLocation();
    return <p>{location.pathname} von {location.state.from}</p>;
  }
  render(
    <MemoryRouter initialEntries={['/statistics?year=2026']}>
      <Routes>
        <Route path="/statistics" element={<TeamActivitiesTable params={{}} staffId="" />} />
        <Route path="/activities/:id" element={<Destination />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(useActivitiesPaged).toHaveBeenLastCalledWith(expect.objectContaining({ hasStaff: true }), 1, 50);
  expect(vi.mocked(useActivitiesPaged).mock.lastCall?.[0]?.staffIds).toBeUndefined();
  expect(screen.getByRole('cell', { name: 'Anna, Max' })).toBeVisible();
  const link = screen.getByRole('link', { name: /Aktivität öffnen.*02.11.2026/ });
  expect(link).toHaveAttribute('href', '/activities/activity');
  fireEvent.click(link);
  expect(screen.getByText('/activities/activity von /statistics?year=2026')).toBeVisible();
});

describe('individual team activities', () => {
  it('filters by person and period and displays their individual time alongside the activity duration', () => {
    render(
      <MemoryRouter><TeamActivitiesTable
        params={{ from: '2026-11-01', to: '2026-11-30', projectId: 'project', type: 'event' }}
        staffId="anna"
      /></MemoryRouter>,
    );
    expect(useActivitiesPaged).toHaveBeenCalledWith(
      expect.objectContaining({
        staffIds: ['anna'],
        projectIds: ['project'],
        from: '2026-11-01',
        to: '2026-11-30',
        type: 'event',
        executionStatuses: ['completed', 'planned', 'cancelled'],
      }),
      1,
      50,
    );
    expect(screen.getByRole('columnheader', { name: 'Einsatzzeit (min)' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '45' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '120' })).toBeInTheDocument();
  });
});

vi.mock('@/components/Toast', () => ({ useToast: () => ({ showToast: vi.fn() }), useProgressToast: vi.fn() }));

vi.mock('@/lib/orgScope', () => ({ useOrgScopedQueryState: () => ({ scope: 'org-a' }) }));
vi.mock('./export/activitiesExport', async (original) => ({
  ...(await original<typeof import('./export/activitiesExport')>()),
  exportActivitiesAsCsv: vi.fn(), exportActivitiesAsExcel: vi.fn(),
}));
import { exportActivitiesAsCsv, exportActivitiesAsExcel } from './export/activitiesExport';

it.each(['csv', 'xlsx'] as const)('exports all filtered activities as %s with individual time', async (format) => {
  render(<MemoryRouter><TeamActivitiesTable params={{ type: 'event', projectId: 'project', from: '2026-11-01', to: '2026-11-30', weekdays: [1], closureState: 'open' }} staffId="anna" /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: format === 'csv' ? 'CSVKomplett' : 'Als ExcelKomplett' }));
  await waitFor(() => expect(format === 'csv' ? exportActivitiesAsCsv : exportActivitiesAsExcel).toHaveBeenCalledWith(expect.objectContaining({
    activities: [{ id: 'all-pages' }], staffId: 'anna', fileName: expect.stringContaining(`.${format}`),
  })));
  expect(fetchAllActivities).toHaveBeenCalledWith(expect.objectContaining({ staffIds: ['anna'], projectIds: ['project'], type: 'event', weekdays: [1], closureState: 'open', from: '2026-11-01', to: '2026-11-30', executionStatuses: ['completed', 'planned', 'cancelled'] }), 'org-a');
});
