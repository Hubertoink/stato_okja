import { ActivityExecutionStatus, ActivityType } from '../common/enums';
import { visitorFeatureStatistics } from '../stats/visitor-feature-statistics';
import { VisitorFeature } from './entities/visitor-feature.entity';
import { validateVisitorFeatures } from './visitor-features';

const feature: VisitorFeature = {
  id: 'a',
  orgId: 'org',
  name: 'Test',
  description: '',
  kind: 'binary',
  active: true,
  options: ['Ja', 'Nein'],
  projectId: null,
  activityType: ActivityType.EVENT,
};
const base = {
  type: ActivityType.EVENT,
  projectId: null,
  executionStatus: ActivityExecutionStatus.COMPLETED,
  countTotal: 7,
};
const entry = { featureId: 'a', counts: [3, 4] };
const load = async () => [feature];

it('checks each feature separately against the final attendance', async () => {
  await expect(
    validateVisitorFeatures(
      { ...base, visitorFeatures: [entry, { ...entry, featureId: 'b' }] },
      async () => [feature, { ...feature, id: 'b' }],
    ),
  ).resolves.toBeUndefined();
  for (const counts of [[-1, 0], [1.5, 0], [4, 4], [1], [1, 2, 3]]) {
    await expect(
      validateVisitorFeatures({ ...base, visitorFeatures: [{ ...entry, counts }] }, load),
    ).rejects.toThrow();
  }
  await expect(
    validateVisitorFeatures({ ...base, visitorFeatures: [entry, entry] }, load),
  ).rejects.toThrow();
  await expect(
    validateVisitorFeatures({ ...base, countTotal: 6, visitorFeatures: [entry] }, load, [entry]),
  ).rejects.toThrow();
});

it('rejects new answers outside the scope but preserves unchanged archived answers', async () => {
  const activity = { ...base, visitorFeatures: [entry] };
  await expect(validateVisitorFeatures(activity, async () => [])).rejects.toThrow();
  await expect(
    validateVisitorFeatures(activity, async () => [{ ...feature, projectId: 'other' }]),
  ).rejects.toThrow();
  await expect(
    validateVisitorFeatures({ ...activity, type: ActivityType.OUTREACH }, load),
  ).rejects.toThrow();
  for (const executionStatus of [
    ActivityExecutionStatus.PLANNED,
    ActivityExecutionStatus.CANCELLED,
  ]) {
    await expect(validateVisitorFeatures({ ...activity, executionStatus }, load)).rejects.toThrow();
  }
  const archived = async () => [{ ...feature, active: false }];
  await expect(validateVisitorFeatures(activity, archived, [entry])).resolves.toBeUndefined();
  await expect(
    validateVisitorFeatures(activity, archived, [{ ...entry, counts: [1, 1] }]),
  ).rejects.toThrow();
});

it('separates zero from missing data and combines months across years without counting visits twice', () => {
  const result = visitorFeatureStatistics(feature, [
    { date: '2026-01-03', countTotal: 12, visitorFeatures: [{ ...entry, counts: [0, 0] }] },
    { date: '2025-12-30', countTotal: 8, visitorFeatures: [entry, { ...entry, featureId: 'b' }] },
    { date: '2026-01-04', countTotal: 4, visitorFeatures: null },
  ]);
  expect(result.total).toMatchObject({
    activities: 3,
    recordedActivities: 2,
    total: 24,
    recorded: 20,
    counts: [3, 4],
  });
  expect(result.days).toEqual([
    { date: '2025-12-30', recorded: 8, counts: [3, 4] },
    { date: '2026-01-03', recorded: 12, counts: [0, 0] },
  ]);
  expect(result.months.map((row) => [row.month, row.recorded, row.total])).toEqual([
    ['2025-12', 8, 8],
    ['2026-01', 12, 16],
  ]);
});
