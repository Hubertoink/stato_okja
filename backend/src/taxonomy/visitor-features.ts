import { BadRequestException } from '@nestjs/common';
import type { Activity } from '../activities/entities/activity.entity';
import { ActivityExecutionStatus } from '../common/enums';
import { VisitorFeature } from './entities/visitor-feature.entity';

export function appliesToActivity(
  feature: VisitorFeature,
  activity: Pick<Activity, 'type' | 'projectId'>,
) {
  return (
    (!feature.activityType || feature.activityType === activity.type) &&
    (!feature.projectId || feature.projectId === activity.projectId)
  );
}

export async function validateVisitorFeatures(
  activity: Pick<
    Activity,
    'visitorFeatures' | 'type' | 'projectId' | 'executionStatus' | 'countTotal'
  >,
  load: () => Promise<VisitorFeature[]>,
  previous: Activity['visitorFeatures'] = [],
) {
  if (!activity.visitorFeatures?.length) return;
  if (activity.executionStatus !== ActivityExecutionStatus.COMPLETED) {
    throw new BadRequestException(
      'Besuchermerkmale sind nur bei durchgeführten Aktivitäten möglich.',
    );
  }
  const definitions = new Map((await load()).map((feature) => [feature.id, feature]));
  const seen = new Set<string>();
  for (const { featureId, counts } of activity.visitorFeatures) {
    const feature = definitions.get(featureId);
    if (seen.has(featureId)) throw new BadRequestException('Besuchermerkmal doppelt angegeben.');
    seen.add(featureId);
    const old = previous?.find((entry) => entry.featureId === featureId);
    const unchanged = old && JSON.stringify(old.counts) === JSON.stringify(counts);
    if ((!feature?.active && !unchanged) || (feature && !appliesToActivity(feature, activity))) {
      throw new BadRequestException(
        'Dieses Besuchermerkmal ist für die Aktivität nicht verfügbar.',
      );
    }
    if (
      (feature && counts.length !== feature.options.length) ||
      counts.some((value) => !Number.isSafeInteger(value) || value < 0) ||
      counts.reduce((sum, value) => sum + value, 0) > activity.countTotal
    ) {
      throw new BadRequestException(
        'Die Merkmalswerte müssen zur Gesamtzahl der Teilnahmen passen.',
      );
    }
  }
}
