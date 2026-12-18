import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { createRef } from 'react';
import { Button } from '@/components/ui/Button';
import {
  useVisitorFeatureFilter,
  type VisitorFeatureHandle,
  VisitorFeatureStatistics,
} from './VisitorFeatureStatistics';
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
  days: [{ date: '2026-01-03', recorded: 20, counts: [8, 10] }],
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

function Report() {
  const selection = useVisitorFeatureFilter(true, 'org');
  const ref = createRef<VisitorFeatureHandle>();
  return (
    <>
      <Button onClick={() => ref.current?.export()}>Export</Button>
      {selection.chips}
      <VisitorFeatureStatistics
        ref={ref}
        params={params}
        selection={selection}
        renderRing={(id, _title, segments) => (
          <ul aria-label={id}>
            {segments.map((segment) => (
              <li key={segment.name}>
                {segment.name} · {segment.value}
              </li>
            ))}
          </ul>
        )}
        renderTrend={(days, label) => (
          <p>
            {label} am {days[0].date} · {days[0].totalParticipants}
          </p>
        )}
      >
        <p>Aktivitätentabelle</p>
      </VisitorFeatureStatistics>
    </>
  );
}

const params = {
  from: '2026-01-01',
  to: '2026-02-28',
  weekdays: [1, 3],
  projectId: 'p',
  type: 'event',
  closureState: 'open' as const,
};

function showReport() {
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <Report />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

it('passes all activity filters to statistics and exports only the selected response', async () => {
  vi.mocked(api.get).mockImplementation(
    async (path) =>
      ({
        data: path === '/taxonomy/visitor-features' ? [feature] : series,
      }) as never,
  );
  showReport();
  expect(await screen.findByText('Ja · 8')).toBeVisible();
  expect(api.get).toHaveBeenCalledWith(
    '/stats/visitor-features',
    expect.objectContaining({
      params: { ...params, weekdays: '1,3', featureId: 'a' },
    }),
  );
  expect(screen.queryByRole('combobox')).toBeNull();
  expect(screen.getByText('Mit Erhebung · 2')).toBeVisible();
  expect(screen.getByText('Ohne Erhebung · 1')).toBeVisible();
  expect(screen.getByText('Aktivitätentabelle')).toBeVisible();
  expect(screen.queryByText('Monatswerte als Tabelle')).toBeNull();
  expect(screen.getByText('Beispiel · mit Antwort am 2026-01-03 · 18')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Keine Angabe' }));
  expect(screen.queryByText('Ja · 8')).toBeNull();
  expect(screen.getByText('Keine Angabe · 2')).toBeVisible();
  expect(screen.getByText('Beispiel · Keine Angabe am 2026-01-03 · 2')).toBeVisible();
  for (const [label, format] of [
    ['CSV', 'csv'],
    ['Excel', 'xlsx'],
  ]) {
    expect(screen.queryByRole('button', { name: label })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    const button = await screen.findByRole('button', { name: label });
    fireEvent.click(button);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(exportFeatureMatrix).toHaveBeenCalledWith(
      featureExportMatrix(feature, featureSeriesRows(feature, series, '2'), params.from, params.to),
      format,
    );
  }
});

it('switches feature chips and keeps unrecorded visits out of the ring and filtered export', async () => {
  const count = {
    ...feature,
    id: 'b',
    name: 'Erstbesuche',
    kind: 'count' as const,
    options: ['Anzahl'],
    isInherited: true,
    sourceOrgName: 'Verbund',
  };
  const counted = { total: { ...total, recorded: 25, counts: [8] }, months: [] };
  vi.mocked(api.get).mockImplementation(
    async (path, config) =>
      ({
        data:
          path === '/taxonomy/visitor-features'
            ? [feature, count]
            : (config?.params as { featureId?: string })?.featureId === 'b'
              ? counted
              : series,
      }) as never,
  );
  showReport();
  fireEvent.click(await screen.findByRole('button', { name: 'Nein' }));
  fireEvent.click(screen.getByRole('button', { name: 'Erstbesuche · Verbund' }));
  expect(await screen.findByText('Erstbesuche · 8')).toBeVisible();
  expect(screen.getByText('Übrige erfasste Teilnahmen · 17')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Alle Antworten' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Export' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Excel' }));
  await waitFor(() =>
    expect(exportFeatureMatrix).toHaveBeenLastCalledWith(
      featureExportMatrix(count, featureSeriesRows(count, counted, ''), params.from, params.to),
      'xlsx',
    ),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Beispiel' }));
  expect(screen.getByRole('button', { name: 'Alle Antworten' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

it('does not draw a percentage for an empty denominator', async () => {
  vi.mocked(api.get).mockImplementation(
    async (path) =>
      ({
        data:
          path === '/taxonomy/visitor-features'
            ? [feature]
            : { total: { ...total, recorded: 0, counts: [0, 0] }, months: [] },
      }) as never,
  );
  showReport();
  expect(
    await screen.findByText('Keine erfassten Teilnahmen im gewählten Zeitraum.'),
  ).toBeVisible();
  expect(screen.queryByLabelText('feature-distribution')).toBeNull();
});
