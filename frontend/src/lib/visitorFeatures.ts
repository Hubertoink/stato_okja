import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { useOrgScopedQueryState } from './orgScope';

export type VisitorFeature = {
  id: string;
  name: string;
  description: string;
  kind: 'count' | 'binary' | 'distribution';
  options: string[];
  active: boolean;
  isInherited?: boolean;
  sourceOrgName?: string | null;
  projectId: string | null;
  activityType: string | null;
};
export type VisitorCounts = { featureId: string; counts: number[] };
export type FeatureInput = Omit<VisitorFeature, 'id' | 'isInherited' | 'sourceOrgName' | 'active'>;
const path = '/taxonomy/visitor-features';

export function useVisitorFeatures(enabled = true) {
  const { scopeKey, ready } = useOrgScopedQueryState();
  return useQuery({
    queryKey: ['visitor-features', scopeKey],
    enabled: ready && enabled,
    queryFn: async () => (await api.get<VisitorFeature[]>(path)).data,
    staleTime: 30_000,
  });
}

export function useSaveVisitorFeature() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (
      input: FeatureInput | { id: string; active?: boolean; description?: string },
    ) => {
      if ('id' in input) {
        const { id, ...body } = input;
        return (await api.patch<VisitorFeature>(path + '/' + id, body)).data;
      }
      return (await api.post<VisitorFeature>(path, input)).data;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['visitor-features'] }),
  });
}

export function invalidVisitorCounts(values: VisitorCounts[] | null | undefined, total: number) {
  return (
    values?.some(
      (entry) =>
        entry.counts.some((value) => value < 0 || !Number.isSafeInteger(value)) ||
        entry.counts.reduce((sum, value) => sum + value, 0) > total,
    ) ?? false
  );
}

export function featureLabels(feature: VisitorFeature) {
  return feature.kind === 'count' ? [feature.name] : [...feature.options, 'Keine Angabe'];
}

export function featureValues(feature: VisitorFeature, counts: number[], recorded: number) {
  return feature.kind === 'count'
    ? counts
    : [...counts, recorded - counts.reduce((a, b) => a + b, 0)];
}
