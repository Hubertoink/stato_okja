import type { QueryClient } from '@tanstack/react-query';
import type { ActivitiesFilter, Activity, PagedActivitiesResult } from './activities';

export type Change =
  { kind: 'create' | 'update'; activity: Activity } | { kind: 'delete'; id: string };

function inRange(value: number | null | undefined, min?: number, max?: number) {
  return (
    (min == null || (value != null && value >= min)) &&
    (max == null || (value != null && value <= max))
  );
}

// Mirror ActivityListQuery only for confirmed records. When membership depends
// on server-only data (closure calendar or SQL wildcard search), wait for GET.
function matches(a: Activity, f: ActivitiesFilter): boolean | undefined {
  const day = a.date.slice(0, 10);
  if ((f.from && day < f.from) || (f.to && day > f.to)) return false;
  if (f.weekdays?.length && !f.weekdays.includes(new Date(day + 'T00:00:00Z').getUTCDay()))
    return false;
  if (f.types?.length ? !f.types.includes(a.type) : f.type && f.type !== a.type) return false;
  if (
    f.locationIds?.length
      ? !f.locationIds.includes(a.locationId ?? '')
      : f.locationId && f.locationId !== a.locationId
  )
    return false;
  if (f.projectIds?.length && !f.projectIds.includes(a.projectId ?? '')) return false;
  if (
    (f.categoryIds?.length || f.uncategorized) &&
    !(f.uncategorized && !a.categories?.length) &&
    !a.categories?.some((c) => f.categoryIds?.includes(c.id))
  )
    return false;
  if (f.tagIds?.length && !a.tags?.some((t) => f.tagIds?.includes(t.id))) return false;
  if (f.hasStaff && !a.staff?.length) return false;
  if (f.staffIds?.length && !a.staff?.some((s) => f.staffIds?.includes(s.id))) return false;
  if (f.hasContributions && !a.contributions?.length) return false;
  if (
    f.contributorIds?.length &&
    !a.contributions?.some((c) => f.contributorIds?.includes(c.contributorId))
  )
    return false;
  if (
    f.visitorFeatureIds?.length &&
    !a.visitorFeatures?.some((v) => f.visitorFeatureIds?.includes(v.featureId))
  )
    return false;
  if (
    f.cohortIds?.length &&
    !a.cohorts?.some((c) => f.cohortIds?.includes(c.cohortId) && c.m + c.w + c.d > 0)
  )
    return false;
  if (
    f.executionStatuses?.length &&
    !f.executionStatuses.includes(a.executionStatus ?? 'completed')
  )
    return false;
  if (f.hasNotes != null && f.hasNotes !== !!a.notes?.trim()) return false;
  if (
    !inRange(a.countTotal, f.participantsMin, f.participantsMax) ||
    !inRange(a.durationMinutes, f.durationMin, f.durationMax)
  )
    return false;
  if (f.closureState || /[%_\\]/.test(f.search || '')) return undefined;
  const term = f.search?.trim().toLowerCase();
  return !term || [a.title, a.project?.title].some((text) => text?.toLowerCase().includes(term));
}

function compare(a: Activity, b: Activity, f: ActivitiesFilter) {
  const direction = f.order === 'asc' ? 1 : -1;
  // PostgreSQL sorts null times last for ASC, first for DESC.
  const key = (row: Activity) => row.date.slice(0, 10) + (row.startTime?.padEnd(8, ':00') || '~');
  const left = key(a);
  const right = key(b);
  return left === right ? a.id.localeCompare(b.id) : left < right ? -direction : direction;
}

export function applyActivityChange(qc: QueryClient, scopeKey: string, change: Change) {
  const saved = change.kind === 'delete' ? undefined : change.activity;
  const id = change.kind === 'delete' ? change.id : change.activity.id;
  const detail = ['activity', scopeKey, id];
  const lists = ['activities', scopeKey];
  if (!id || (saved && (!saved.date || (saved.orgId && saved.orgId !== scopeKey)))) return;

  // React Query reverts cancelled reads synchronously. Cancel before modifying
  // any state so an older in-flight response cannot undo the confirmed write.
  void qc.cancelQueries({ queryKey: lists });
  void qc.cancelQueries({ queryKey: detail });
  const entries = qc.getQueriesData<Activity[] | PagedActivitiesResult>({ queryKey: lists });
  let before = qc.getQueryData<Activity>(detail);
  for (const [, result] of entries) {
    const rows = Array.isArray(result) ? result : result?.data;
    const existing = rows?.find((row) => row.id === id);
    if (existing && (!before || (existing.version ?? 0) > (before.version ?? 0))) before = existing;
  }
  if (saved && (before?.version ?? 0) > (saved.version ?? 0)) return;

  if (saved) qc.setQueryData(detail, saved);
  else qc.removeQueries({ queryKey: detail, exact: true });

  for (const [key, result] of entries) {
    if (!result) continue;
    const page = Array.isArray(result) ? undefined : result;
    const rows = Array.isArray(result) ? result : result.data;
    const filters = (key[page ? 3 : 2] ?? {}) as ActivitiesFilter;
    const included = rows.some((row) => row.id === id);
    const wasMatch = included || (before && matches(before, filters));
    const isMatch = saved ? matches(saved, filters) : false;
    if (isMatch === undefined || (!wasMatch && !isMatch)) continue;

    const data = rows.filter((row) => row.id !== id);
    // Never prepend the newest row to every cached page. A boundary gap or
    // displaced neighbour is filled by the authoritative background request.
    const first = rows[0];
    const last = rows[rows.length - 1];
    if (
      saved &&
      isMatch &&
      (!page || page.page === 1 || (first && compare(saved, first, filters) >= 0)) &&
      (!page ||
        page.page * page.pageSize >= page.total ||
        (last && compare(saved, last, filters) <= 0))
    ) {
      const index = data.findIndex((row) => compare(saved, row, filters) < 0);
      data.splice(index < 0 ? data.length : index, 0, saved);
    }
    if (page) {
      const delta = Number(isMatch) - Number(!!wasMatch);
      qc.setQueryData(key, {
        ...page,
        data: data.slice(0, page.pageSize),
        total: Math.max(0, page.total + delta),
      });
    } else {
      qc.setQueryData(key, data);
    }
  }
}
