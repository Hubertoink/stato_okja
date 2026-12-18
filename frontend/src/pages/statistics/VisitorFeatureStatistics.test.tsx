import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { VisitorFeatureStatistics } from './VisitorFeatureStatistics';
import {
  exportFeatureMatrix,
  featureExportMatrix,
  featureSeriesRows,
} from './export/visitorFeatureExport';
import type { VisitorFeature } from '@/lib/visitorFeatures';
import { api } from '@/lib/api';

vi.mock('@/lib/orgScope', () => ({
  useOrgScopedQueryState: () => ({ scopeKey: 'org', ready: true }),
}));
vi.mock('@/lib/api', () => ({ api: { get: vi.fn() } }));
vi.mock('./export/visitorFeatureExport', async (original) => ({
  ...(await original<typeof import('./export/visitorFeatureExport')>()),
  exportFeatureMatrix: vi.fn(),
}));

const feature: VisitorFeature = {
  id: 'a',
  name: 'Beispiel',
  description: '',
  kind: 'binary',
  active: true,
  options: ['Ja', 'Nein'],
  activityType: null,
  projectId: null,
};
const total = {
  activities: 3,
  total: 40,
  recordedActivities: 2,
  recorded: 20,
  counts: [8, 10],
  month: '',
};
const series = {
  total,
  months: [
    { ...total, activities: 2, total: 20, month: '2026-01' },
    {
      ...total,
      activities: 1,
      total: 20,
      month: '2026-02',
      recorded: 0,
      recordedActivities: 0,
      counts: [0, 0],
    },
  ],
};

it('uses recorded visits as denominator and distinguishes zero from a missing month', () => {
  const rows = featureSeriesRows(feature, series, '');
  expect(rows[0].items.map((item) => [item.label, item.value, item.percent])).toEqual([
    ['Ja', 8, 40],
    ['Nein', 10, 50],
    ['Keine Angabe', 2, 10],
  ]);
  const matrix = featureExportMatrix(feature, rows);
  expect(matrix[3].slice(-6)).toEqual(['', '', '', '', '', '']);
  const count = { ...feature, kind: 'count' as const, options: ['Anzahl'] };
  const zeros = featureSeriesRows(count, { total: { ...total, counts: [0] }, months: [] }, '');
  expect(featureExportMatrix(count, zeros)[1].slice(-2)).toEqual([0, 0]);
});

it('passes all activity filters to statistics and exports only the selected response', async () => {
  vi.mocked(api.get).mockImplementation(
    async (path) =>
      ({
        data: path === '/taxonomy/visitor-features' ? [feature] : series,
      }) as never,
  );
  const client = new QueryClient();
  const params = {
    from: '2026-01-01',
    to: '2026-02-28',
    weekdays: [1, 3],
    projectId: 'p',
    type: 'event',
    closureState: 'open' as const,
  };
  render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <VisitorFeatureStatistics params={params} />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  expect(await screen.findByText('8 · 40 %')).toBeVisible();
  expect(api.get).toHaveBeenCalledWith(
    '/stats/visitor-features',
    expect.objectContaining({
      params: { ...params, weekdays: '1,3', featureId: 'a' },
    }),
  );
  fireEvent.change(screen.getByRole('combobox', { name: 'Antwort' }), { target: { value: '2' } });
  expect(screen.queryByText('8 · 40 %')).toBeNull();
  expect(screen.getByText('2 · 10 %')).toBeVisible();
  for (const [label, format] of [
    ['CSV', 'csv'],
    ['Excel', 'xlsx'],
  ]) {
    const button = screen.getByRole('button', { name: label });
    fireEvent.click(button);
    await waitFor(() => expect(button).toBeEnabled());
    expect(exportFeatureMatrix).toHaveBeenCalledWith(
      featureExportMatrix(feature, featureSeriesRows(feature, series, '2'), params.from, params.to),
      format,
    );
  }
});
