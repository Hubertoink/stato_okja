import type { Activity } from '../activities/entities/activity.entity';
import type { VisitorFeature } from '../taxonomy/entities/visitor-feature.entity';

type Input = Pick<Activity, 'countTotal' | 'visitorFeatures'> & { month: string };
type Period = {
  month: string;
  activities: number;
  recordedActivities: number;
  total: number;
  recorded: number;
  counts: number[];
};

export function visitorFeatureStatistics(feature: VisitorFeature, activities: Input[]) {
  const period = (month: string): Period => ({
    month,
    activities: 0,
    recordedActivities: 0,
    total: 0,
    recorded: 0,
    counts: feature.options.map(() => 0),
  });
  const total = period('');
  const months = new Map<string, Period>();
  for (const activity of activities) {
    const current = months.get(activity.month) ?? period(activity.month);
    months.set(activity.month, current);
    const entry = activity.visitorFeatures?.find((value) => value.featureId === feature.id);
    for (const row of [current, total]) {
      row.activities++;
      row.total += activity.countTotal;
      if (!entry) continue;
      row.recordedActivities++;
      row.recorded += activity.countTotal;
      entry.counts.forEach((value, index) => {
        row.counts[index] += value;
      });
    }
  }
  return { total, months: [...months.values()].sort((a, b) => a.month.localeCompare(b.month)) };
}
