import { QueryClient } from '@tanstack/react-query';
import { expect, it } from 'vitest';
import type { Activity, PagedActivitiesResult } from './activities';
import { applyActivityChange } from './activityCache';

const row = (id: string, date = '2026-03-01'): Activity => ({
  id,
  orgId: 'A',
  date,
  type: 'event',
  version: 1,
  startTime: '12:00',
});
const page = (data: Activity[], total = data.length, page = 1): PagedActivitiesResult => ({
  data,
  total,
  page,
  pageSize: 2,
});
const first = ['activities', 'A', 'paged', { order: 'desc' }, 1, 2];
const calendar = ['activities', 'A', { from: '2026-03-01', to: '2026-03-31' }];

it('inserts a confirmed row once in the correct page and calendar, ignoring older reads', async () => {
  const qc = new QueryClient();
  const second = [...first.slice(0, 4), 2, 2];
  const other = ['activities', 'B', {}];
  const asc = ['activities', 'A', 'paged', { order: 'asc' }, 1, 2];
  const march = [row('a'), row('b')];
  qc.setQueryData(first, page(march, 3));
  qc.setQueryData(second, page([row('c', '2026-02-28')], 3, 2));
  qc.setQueryData(calendar, march);
  qc.setQueryData(asc, page(march));
  qc.setQueryData(other, []);
  const stale = qc.prefetchQuery({ queryKey: first, queryFn: async () => page(march) });
  const activity = row('new', '2026-03-02');
  applyActivityChange(qc, 'A', { kind: 'create', activity });
  await stale;
  applyActivityChange(qc, 'A', { kind: 'create', activity });
  expect(qc.getQueryData(first)).toEqual(page([activity, row('a')], 4));
  expect(qc.getQueryData(second)).toEqual(page([row('c', '2026-02-28')], 4, 2));
  expect(qc.getQueryData(asc)).toEqual(page(march, 3));
  expect(qc.getQueryData(calendar)).toEqual([activity, ...march]);
  expect(qc.getQueryData(other)).toEqual([]);
  qc.clear();
});

it('moves edited activities between filtered results and removes deleted details', () => {
  const qc = new QueryClient();
  const activity = {
    ...row('a'),
    visitorFeatures: [{ featureId: 'v', counts: [0] }],
    title: 'Sport',
  };
  const filter = [
    'activities',
    'A',
    'paged',
    { search: 'sport', visitorFeatureIds: ['v'], weekdays: [0] },
    1,
    2,
  ];
  const next = ['activities', 'A', { from: '2026-04-01' }];
  const detail = ['activity', 'A', 'a'];
  qc.setQueryData(filter, page([]));
  qc.setQueryData(calendar, []);
  qc.setQueryData(next, []);
  applyActivityChange(qc, 'A', { kind: 'create', activity });
  expect(qc.getQueryData(filter)).toEqual(page([activity]));
  const edited = { ...activity, date: '2026-04-01', version: 2 };
  applyActivityChange(qc, 'A', { kind: 'update', activity: edited });
  expect(qc.getQueryData(filter)).toEqual(page([]));
  expect(qc.getQueryData(calendar)).toEqual([]);
  expect(qc.getQueryData(next)).toEqual([edited]);
  expect(qc.getQueryData(detail)).toEqual(edited);
  applyActivityChange(qc, 'A', { kind: 'delete', id: 'a' });
  expect(qc.getQueryData(next)).toEqual([]);
  expect(qc.getQueryData(detail)).toBeUndefined();
  qc.clear();
});

it('does not insert outside active filters or invent closure data', () => {
  const qc = new QueryClient();
  const filters = [
    { staffIds: ['other'] },
    { contributorIds: ['other'] },
    { projectIds: ['other'] },
    { types: ['outreach'] },
    { locationIds: ['other'] },
    { hasNotes: true },
    { tagIds: ['t'] },
    { categoryIds: ['other'] },
    { closureState: 'open' },
    { participantsMin: 5 },
    { durationMax: 10 },
    { executionStatuses: ['planned'] },
    { visitorFeatureIds: ['feature'] },
    { cohortIds: ['age'] },
  ];
  const keys = filters.map((filter) => ['activities', 'A', filter]);
  for (const key of keys) qc.setQueryData(key, []);
  applyActivityChange(qc, 'A', { kind: 'create', activity: row('a') });
  for (const key of keys) expect(qc.getQueryData(key)).toEqual([]);
  qc.clear();
});
