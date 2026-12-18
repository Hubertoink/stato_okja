import { useEffect } from 'react';
import { applyActivityChange, type Change } from './activityCache';
import { addDevMetricEvent } from './devMetrics';
import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { devToolsFeatureEnabled } from './devToolsConfig';
import { api, getAuthSessionGeneration } from './api';
import { useOrgScopeKey, useOrgScopedQueryState } from './orgScope';
import type { VisitorCounts } from './visitorFeatures';
import type { Location } from './locations';
import type { Project } from './projects';
import type { ActivityExecutionStatus } from './activityExecutionStatus';
import type { OrganizationClosureStateFilter } from './orgs';
import { usePublicConfig } from './publicConfig';

function invalidateStatsQueries(qc: QueryClient, scopeKey: string) {
  void qc.invalidateQueries({
    predicate: (q) => {
      const k = q.queryKey;
      return (
        Array.isArray(k) &&
        typeof k[0] === 'string' &&
        ((k[0] as string).startsWith('stats:') || k[0] === 'custom-kpi-results') &&
        k[1] === scopeKey
      );
    },
    refetchType: 'active',
  });
}

let confirmation: {
  scopeKey: string; kind: Change['kind']; id: string; version?: number; time: number;
} | undefined;

function useActivityRenderMetric(scopeKey: string, rows: Activity[] | undefined, view: string) {
  useEffect(() => {
    if (!rows || !confirmation || confirmation.scopeKey !== scopeKey) return;
    const { kind, id, version, time } = confirmation;
    const durationMs = performance.now() - time;
    if (durationMs > 10000) {
      confirmation = undefined;
      return;
    }
    const visible = kind === 'delete'
      ? !rows.some(row => row.id === id)
      : rows.some(row => row.id === id && row.version === version);
    if (!visible) return;
    confirmation = undefined;
    addDevMetricEvent({
      kind: 'flow', status: 'success', name: 'activity-confirmed-to-render',
      durationMs, meta: { action: kind, view },
    });
  }, [scopeKey, rows, view]);
}

function mutationOrigin(scopeKey: string) {
  return { scopeKey, session: getAuthSessionGeneration() };
}

function confirmActivity(qc: QueryClient, origin: ReturnType<typeof mutationOrigin>, change: Change) {
  if (origin.session !== getAuthSessionGeneration()) return;
  const { scopeKey } = origin;
  if (devToolsFeatureEnabled) {
    confirmation = {
      scopeKey, kind: change.kind, time: performance.now(),
      id: change.kind === 'delete' ? change.id : change.activity.id,
      version: change.kind === 'delete' ? undefined : change.activity.version,
    };
  }
  applyActivityChange(qc, scopeKey, change);
  void qc.invalidateQueries({ queryKey: ['activities', scopeKey] });
  void qc.invalidateQueries({ queryKey: ['activities-filter-taxonomy-availability', scopeKey] });
  invalidateStatsQueries(qc, scopeKey);
}

function applyOrgScopeParam(qp: Record<string, unknown>, scope: string | null | undefined) {
  if (typeof scope === 'string') {
    qp.orgId = scope;
    return;
  }
  if (scope === null) {
    qp.orgId = '';
  }
}

export interface Activity {
  orgId?: string | null;
  id: string;
  version?: number;
  date: string; // ISO date
  startTime?: string | null;
  endTime?: string | null;
  durationMinutes?: number | null;
  staffTimes?: Array<{ staffId: string; minutes: number }> | null;
  contributions?: Array<{ contributorId: string; minutes: number }> | null;
  executionStatus?: ActivityExecutionStatus | null;
  type: 'open_door' | 'project_open' | 'project_closed' | 'event' | 'outreach';
  locationId?: string | null;
  projectId?: string | null;
  location?: Location; // eager loaded on backend
  project?: Project | null; // eager loaded on backend
  title?: string | null;
  tags?: Array<{ id: string; name: string; color?: string | null }>;
  categories?: Array<{ id: string; name: string; color?: string | null }>;
  staff?: Array<{ id: string; name: string }>;
  visitorFeatures?: VisitorCounts[] | null;
  countMale?: number;
  countFemale?: number;
  countDiverse?: number;
  countTotal?: number;
  notes?: string | null;
  // per-gender cohort breakdown stored on the backend (optional on read)
  cohorts?: Array<{ cohortId: string; m: number; w: number; d: number }>;
}

export type ActivitiesFilter = {
  search?: string;
  from?: string;
  to?: string;
  weekdays?: number[];
  type?: string; // legacy single-type (kept for compatibility)
  types?: string[];
  locationId?: string; // legacy single-location
  locationIds?: string[];
  projectIds?: string[];
  categoryIds?: string[];
  uncategorized?: boolean;
  tagIds?: string[];
  staffIds?: string[];
  hasStaff?: boolean;
  contributorIds?: string[];
  hasContributions?: boolean;
  cohortIds?: string[];
  visitorFeatureIds?: string[];
  executionStatuses?: ActivityExecutionStatus[];
  closureState?: OrganizationClosureStateFilter;
  hasNotes?: boolean;
  participantsMin?: number;
  participantsMax?: number;
  durationMin?: number;
  durationMax?: number;
  order?: 'asc'|'desc'; // sort by date/startTime
};

type ActivitiesQueryOptions = {
  enabled?: boolean;
  refetchOnWindowFocus?: boolean | 'always';
  refetchIntervalMs?: number;
  refetchOnMount?: boolean | 'always';
  staleTimeMs?: number;
};

export function buildActivityQueryParams(
  params?: ActivitiesFilter,
  scope?: string | null | undefined,
) {
  const qp: Record<string, unknown> = { ...params };
  applyOrgScopeParam(qp, scope);
  const arrayKeys: (keyof ActivitiesFilter)[] = [
    'types', 'locationIds', 'projectIds', 'categoryIds', 'tagIds', 'staffIds', 'contributorIds', 'cohortIds', 'visitorFeatureIds', 'executionStatuses',
  ];
  for (const key of arrayKeys) {
    const value = params?.[key];
    if (Array.isArray(value) && value.length) qp[key] = value.join(',');
    else if (Array.isArray(value)) delete qp[key];
  }
  if (Array.isArray(params?.weekdays) && params.weekdays.length) qp.weekdays = params.weekdays.join(',');
  else if (Array.isArray(params?.weekdays)) delete qp.weekdays;
  return qp;
}

export function useActivities(params?: ActivitiesFilter, options?: ActivitiesQueryOptions) {
  const { scope, scopeKey, ready } = useOrgScopedQueryState();
  const result = useQuery({
    queryKey: ['activities', scopeKey, params],
    queryFn: ({ signal }) => fetchAllActivities(params, scope, signal),
    enabled: ready && (options?.enabled ?? true),
    refetchOnMount: options?.refetchOnMount ?? 'always',
    refetchOnWindowFocus: options?.refetchOnWindowFocus ?? false,
    refetchOnReconnect: true,
    staleTime: options?.staleTimeMs ?? 0,
    refetchInterval:
      typeof options?.refetchIntervalMs === 'number' && options.refetchIntervalMs > 0
        ? options.refetchIntervalMs
        : false,
  });
  useActivityRenderMetric(scopeKey, result.data, 'range');
  return result;
}

export interface PagedActivitiesResult {
  data: Activity[];
  total: number;
  page: number;
  pageSize: number; // limit
}

export interface ActivitiesFilterAvailability {
  categoryIds: string[];
  tagIds: string[];
  executionStatuses: ActivityExecutionStatus[];
  hasUncategorized: boolean;
  availableYears: string[];
}

export async function fetchActivitiesFilterAvailability(
  scope?: string | null | undefined,
): Promise<ActivitiesFilterAvailability> {
  const qp: Record<string, unknown> = {};
  applyOrgScopeParam(qp, scope);
  const response = await api.get<ActivitiesFilterAvailability>('/activities/filter-availability', {
    params: qp,
  });
  return response.data;
}

/** Load all items only through bounded, paginated API requests. */
export async function fetchAllActivities(
  params?: ActivitiesFilter,
  scope?: string | null | undefined,
  signal?: AbortSignal,
): Promise<Activity[]> {
  const qp = buildActivityQueryParams(params, scope);
  const limit = 50;
  const data: Activity[] = [];
  let page = 1;
  let total = 0;

  do {
    const response = await api.get<PagedActivitiesResult>('/activities', {
      signal,
      params: { ...qp, page, limit },
    });
    const payload = response.data;
    const rows = Array.isArray(payload.data) ? payload.data : [];
    data.push(...rows);
    total = Number.isFinite(payload.total) ? payload.total : data.length;
    if (rows.length === 0) break;
    page += 1;
  } while (data.length < total);

  return data;
}

export function activityPageQuery(
  params: ActivitiesFilter | undefined,
  page: number,
  limit: number,
  scope: string | null | undefined,
  scopeKey: string,
) {
  return {
    queryKey: ['activities', scopeKey, 'paged', params, page, limit],
    queryFn: async ({ signal }: { signal: AbortSignal }) => {
      const qp = buildActivityQueryParams(params, scope);
      const res = await api.get('/activities', {
        signal,
        params: { ...qp, page, limit: Math.min(Math.max(limit, 1), 50) },
      });
      return res.data as PagedActivitiesResult;
    },
  };
}

export function useActivitiesPaged(
  params: ActivitiesFilter | undefined,
  page: number,
  limit: number = 50,
  options?: ActivitiesQueryOptions,
) {
  const { scope, scopeKey, ready } = useOrgScopedQueryState();
  const result = useQuery({
    ...activityPageQuery(params, page, limit, scope, scopeKey),
    enabled: ready && (options?.enabled ?? true),
    refetchOnMount: options?.refetchOnMount ?? 'always',
    refetchOnWindowFocus: options?.refetchOnWindowFocus ?? false,
    refetchOnReconnect: true,
    staleTime: options?.staleTimeMs ?? 0,
    refetchInterval:
      typeof options?.refetchIntervalMs === 'number' && options.refetchIntervalMs > 0
        ? options.refetchIntervalMs
        : false,
    placeholderData: (previous, query) => query?.queryKey[1] === scopeKey ? previous : undefined,
  });
  useActivityRenderMetric(scopeKey, result.isPlaceholderData ? undefined : result.data?.data, 'page');
  return result;
}

export function useActivity(id?: string) {
  const { scopeKey, ready } = useOrgScopedQueryState();
  const { data: publicConfig } = usePublicConfig();
  return useQuery({
    queryKey: ['activity', scopeKey, id],
    queryFn: async () => {
      if (!id) return null;
      const res = await api.get(`/activities/${id}`);
      return res.data as Activity;
    },
    enabled: !!id && ready,
    // Detail records can be restored from session storage independently of the
    // refreshed list. Always revalidate before treating an editor as current.
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: publicConfig?.liveRefreshIntervalMs || false,
  });
}

export function useCreateActivity() {
  const qc = useQueryClient();
  const scopeKey = useOrgScopeKey();
  return useMutation({
    onMutate: () => mutationOrigin(scopeKey),
    mutationFn: async (data: Partial<Activity> & Record<string, unknown>) => {
      const res = await api.post('/activities', data);
      return res.data as Activity;
    },
    onSuccess: (activity, _, origin) => {
      confirmActivity(qc, origin, { kind: 'create', activity });
    },
  });
}

export function useUpdateActivity() {
  const qc = useQueryClient();
  const scopeKey = useOrgScopeKey();
  return useMutation({
    onMutate: () => mutationOrigin(scopeKey),
    mutationFn: async ({ id, data }: { id: string; data: Partial<Activity> & Record<string, unknown> }) => {
      const res = await api.patch(`/activities/${id}`, data);
      return res.data as Activity;
    },
    onSuccess: (activity, _, origin) => {
      confirmActivity(qc, origin, { kind: 'update', activity });
    },
    onError: (error: unknown, variables, origin) => {
      if (origin?.session !== getAuthSessionGeneration()) return;
      if ((error as { response?: { status?: number } }).response?.status !== 409) return;
      void qc.invalidateQueries({ queryKey: ['activity', origin.scopeKey, variables.id] });
      void qc.invalidateQueries({ queryKey: ['activities', origin.scopeKey] });
    },
  });
}

export function useRemoveActivity() {
  const qc = useQueryClient();
  const scopeKey = useOrgScopeKey();
  return useMutation({
    onMutate: () => mutationOrigin(scopeKey),
    mutationFn: async (id: string) => {
      await api.delete(`/activities/${id}`);
      return true;
    },
    onSuccess: (_data, id, origin) => {
      confirmActivity(qc, origin, { kind: 'delete', id });
    },
  });
}
