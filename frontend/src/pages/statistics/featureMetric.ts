import type { Activity } from '@/lib/activities';
import { featureLabels, featureValues, type VisitorFeature } from '@/lib/visitorFeatures';

export function featureMetric(feature: VisitorFeature, answer: string) {
  const name =
    answer === '' ? feature.name : feature.name + ' · ' + featureLabels(feature)[Number(answer)];
  const label = feature.kind !== 'count' && !answer ? name + ' · mit Antwort' : name;
  function value(counts: number[], recorded: number) {
    return answer === ''
      ? counts.reduce((sum, count) => sum + count, 0)
      : featureValues(feature, counts, recorded)[Number(answer)];
  }
  return {
    label,
    value,
    activityValue(activity: Activity) {
      const entry = activity.visitorFeatures?.find((item) => item.featureId === feature.id);
      return entry ? value(entry.counts, activity.countTotal ?? 0) : '';
    },
  };
}

export type FeatureMetric = ReturnType<typeof featureMetric>;
