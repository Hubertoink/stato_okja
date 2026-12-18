import { expect, it } from 'vitest';
import { aggregateStatisticsTrend } from '../statisticsHelpers';
import { featureMetric } from './featureMetric';
import { serializeActivitiesAsCsv } from './export/activitiesExport';
import type { Activity } from '@/lib/activities';
import type { VisitorFeature } from '@/lib/visitorFeatures';

it('groups daily totals by ISO week and keeps missing dates separate from recorded zeros', () => {
  const rows = [
    { date: '2026-01-05', totalParticipants: 0 },
    { date: '2026-01-01', totalParticipants: 3 },
    { date: '2025-12-31', totalParticipants: 5 },
  ];
  expect(aggregateStatisticsTrend(rows, 'week')).toEqual([
    { date: '2026-W01', totalParticipants: 8 },
    { date: '2026-W02', totalParticipants: 0 },
  ]);
  expect(aggregateStatisticsTrend(rows, 'month')).toEqual([
    { date: '2025-12', totalParticipants: 5 },
    { date: '2026-01', totalParticipants: 3 },
  ]);
  expect(aggregateStatisticsTrend(rows, 'day')).toHaveLength(3);
  expect(
    aggregateStatisticsTrend(
      [{ date: '2026-03-29', totalParticipants: 9, activityCount: 2 }],
      'day',
      true,
    )[0].totalParticipants,
  ).toBe(4.5);
});

it('uses the same selected value for the chart, activity row and activity CSV', () => {
  const feature = {
    id: 'a',
    kind: 'binary',
    name: 'Beispiel',
    options: ['Ja', 'Nein'],
  } as VisitorFeature;
  const activity = {
    date: '2026-03-05',
    countTotal: 12,
    visitorFeatures: [{ featureId: 'a', counts: [0, 8] }],
  } as Activity;
  expect(featureMetric(feature, '').activityValue(activity)).toBe(8);
  expect(featureMetric(feature, '0').activityValue(activity)).toBe(0);
  const metric = featureMetric(feature, '2');
  expect(metric.activityValue(activity)).toBe(4);
  expect(metric.activityValue({ ...activity, visitorFeatures: [] })).toBe('');
  const csv = serializeActivitiesAsCsv([activity], () => 'Projekt', undefined, metric);
  expect(csv).toContain('Beispiel · Keine Angabe');
  expect(csv).toContain('05.03.2026');
  expect(csv.endsWith(';"4"')).toBe(true);
});
