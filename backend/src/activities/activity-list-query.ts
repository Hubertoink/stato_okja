import { normalizeExecutionStatus } from './activity-planning';
import { Brackets, ObjectLiteral, Repository, SelectQueryBuilder } from 'typeorm';
import { Activity } from './entities/activity.entity';
import { ActivityExecutionStatus } from '../common/enums';
import { OrgsService } from '../orgs/orgs.service';

export type ActivityListFilters = {
  search?: string;
  from?: string;
  to?: string;
  type?: string;
  types?: string[];
  locationId?: string;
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
  executionStatuses?: string[];
  closureState?: string;
  weekdays?: number[];
  hasNotes?: boolean;
  participantsMin?: number;
  participantsMax?: number;
  durationMin?: number;
  durationMax?: number;
  orgId?: string | null;
  orgIds?: string[];
  order?: 'asc' | 'desc';
};

type ClosureStateFilter = 'closed' | 'open';
type ActivityJoin = 'location' | 'categories' | 'tags' | 'project' | 'staff' | 'attachments';

export function applyActivityRelationJoins<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  activityAlias: string,
  joins: ActivityJoin[],
) {
  for (const join of joins) {
    qb.leftJoinAndSelect(`${activityAlias}.${join}`, join);
  }
  return qb;
}

// A join would multiply aggregate counts for activities with multiple team members.
export function hasAssignedStaff(alias: 'a' | 'activity') {
  return `EXISTS (SELECT 1 FROM activity_staff assignment WHERE assignment."activityId" = ${alias}.id)`;
}

export class ActivityListQuery {
  constructor(
    private readonly activityRepository: Repository<Activity>,
    private readonly orgs: Pick<OrgsService, 'getClosedDatesForOrganizations'>,
  ) {}

  async findAll(filters?: ActivityListFilters): Promise<Activity[]> {
    const qb = await this.build(filters, { includeStaff: true });
    const rows = await qb.getMany();
    if (filters?.cohortIds?.length && !this.usesPostgresCohortQuery()) {
      return rows.filter((row) => this.matchesSelectedCohorts(row, filters.cohortIds));
    }
    return rows;
  }

  async findPaged(
    filters: ActivityListFilters & { page: number; limit: number },
  ): Promise<{ data: Activity[]; total: number; page: number; pageSize: number }> {
    const page = Math.max(filters.page || 1, 1);
    const limit = Math.min(Math.max(filters.limit || 50, 1), 50);

    if (filters?.cohortIds?.length && !this.usesPostgresCohortQuery()) {
      const rows = await (await this.build(filters)).getMany();
      const filteredRows = rows.filter((row) => this.matchesSelectedCohorts(row, filters.cohortIds));
      const start = (page - 1) * limit;
      return {
        data: filteredRows.slice(start, start + limit),
        total: filteredRows.length,
        page,
        pageSize: limit,
      };
    }

    // Bound the page before loading staff, tags and categories. Joining them
    // first multiplies every matching activity, even for the count query.
    const matches = await this.build(filters, { pageIds: true });
    const [ids, total] = await Promise.all([
      matches.clone().select('a.id', 'id').addSelect(['a.date', 'a.startTime'])
        .limit(limit).offset((page - 1) * limit).getRawMany<{ id: string }>(),
      matches.getCount(),
    ]);
    if (!ids.length) return { data: [], total, page, pageSize: limit };
    const rows = await this.build({ orgId: filters.orgId, orgIds: filters.orgIds, order: filters.order });
    const data = await rows.andWhereInIds(ids.map(row => row.id)).getMany();
    return { data, total, page, pageSize: limit };
  }

  async build(
    filters?: ActivityListFilters,
    options?: {
      includeStaff?: boolean;
      pageIds?: boolean;
    },
  ) {
    const qb = this.activityRepository.createQueryBuilder('a');
    if (options?.pageIds) {
      if (filters?.search) qb.leftJoin('a.project', 'project');
      if (filters?.categoryIds?.length || filters?.uncategorized) qb.leftJoin('a.categories', 'categories');
      if (filters?.tagIds?.length) qb.leftJoin('a.tags', 'tags');
      if (filters?.categoryIds?.length || filters?.tagIds?.length || filters?.staffIds?.length) {
        qb.distinct(true);
      }
    } else {
      applyActivityRelationJoins(qb, 'a', ['location', 'categories', 'tags', 'project']).distinct(true);
      if (options?.includeStaff !== false) qb.leftJoinAndSelect('a.staff', 'staff');
    }

    if (filters?.from && filters?.to) {
      qb.andWhere('a.date BETWEEN :from AND :to', { from: filters.from, to: filters.to });
    } else if (filters?.from) {
      qb.andWhere('a.date >= :from', { from: filters.from });
    } else if (filters?.to) {
      qb.andWhere('a.date <= :to', { to: filters.to });
    }
    if (filters?.search) {
      const search = `%${filters.search.trim().toLowerCase()}%`;
      qb.andWhere(
        new Brackets((b) => {
          b.where("LOWER(COALESCE(a.title, '')) LIKE :search", { search });
          b.orWhere("LOWER(COALESCE(project.title, '')) LIKE :search", { search });
        }),
      );
    }
    if (Array.isArray(filters?.orgIds) && filters!.orgIds!.length) {
      qb.andWhere('a.orgId IN (:...orgIds)', { orgIds: filters!.orgIds! });
    } else if (typeof filters?.orgId !== 'undefined') {
      if (filters.orgId === null) qb.andWhere('a.orgId IS NULL');
      else qb.andWhere('a.orgId = :orgId', { orgId: filters.orgId });
    }
    if (filters?.types && filters.types.length) {
      qb.andWhere('a.type IN (:...types)', { types: filters.types });
    } else if (filters?.type) {
      qb.andWhere('a.type = :type', { type: filters.type });
    }
    if (filters?.locationIds && filters.locationIds.length) {
      qb.andWhere('a.locationId IN (:...locationIds)', { locationIds: filters.locationIds });
    } else if (filters?.locationId) {
      qb.andWhere('a.locationId = :locationId', { locationId: filters.locationId });
    }
    if (filters?.projectIds && filters.projectIds.length) {
      qb.andWhere('a.projectId IN (:...projectIds)', { projectIds: filters.projectIds });
    }
    if (filters?.uncategorized) {
      if (filters?.categoryIds && filters.categoryIds.length) {
        qb.andWhere(
          new Brackets((b) => {
            b.where('categories.id IN (:...categoryIds)', { categoryIds: filters.categoryIds });
            b.orWhere('categories.id IS NULL');
          }),
        );
      } else {
        qb.andWhere('categories.id IS NULL');
      }
    } else if (filters?.categoryIds && filters.categoryIds.length) {
      qb.andWhere('categories.id IN (:...categoryIds)', { categoryIds: filters.categoryIds });
    }
    if (filters?.tagIds && filters.tagIds.length) {
      qb.andWhere('tags.id IN (:...tagIds)', { tagIds: filters.tagIds });
    }
    if (filters?.hasStaff) qb.andWhere(hasAssignedStaff('a'));
    if (filters?.staffIds && filters.staffIds.length) {
      // Filter independently so the selected relation still contains the whole team.
      qb.leftJoin('a.staff', 'filteredStaff');
      qb.andWhere('filteredStaff.id IN (:...staffIds)', { staffIds: filters.staffIds });
    }
    if (filters?.visitorFeatureIds?.length) {
      // An explicitly recorded zero is still an observation. Filter before counting/paging.
      const postgres = this.usesPostgresCohortQuery();
      const source = postgres
        ? "jsonb_array_elements(COALESCE(NULLIF(a.visitorFeatures, ''), '[]')::jsonb)"
        : "json_each(COALESCE(NULLIF(a.visitorFeatures, ''), '[]'))";
      const id = postgres ? "feature_entry->>'featureId'" : "json_extract(feature_entry.value, '$.featureId')";
      qb.andWhere(
        'EXISTS (SELECT 1 FROM ' + source + ' AS feature_entry WHERE ' + id + ' IN (:...visitorFeatureIds))',
        { visitorFeatureIds: filters.visitorFeatureIds },
      );
    }
    if (filters?.hasContributions || filters?.contributorIds?.length) {
      const postgres = this.usesPostgresCohortQuery();
      const source = postgres
        ? "jsonb_array_elements(COALESCE(NULLIF(a.contributions, ''), '[]')::jsonb)"
        : "json_each(COALESCE(NULLIF(a.contributions, ''), '[]'))";
      const id = postgres ? "contribution_entry->>'contributorId'" : "json_extract(contribution_entry.value, '$.contributorId')";
      const selected = filters.contributorIds?.length ? ` WHERE ${id} IN (:...contributorIds)` : '';
      qb.andWhere(`EXISTS (SELECT 1 FROM ${source} AS contribution_entry${selected})`,
        filters.contributorIds?.length ? { contributorIds: filters.contributorIds } : {});
    }
    if (filters?.cohortIds && filters.cohortIds.length && this.usesPostgresCohortQuery()) {
      qb.andWhere(
        `EXISTS (
          SELECT 1
          FROM jsonb_array_elements(
            CASE
              WHEN a.cohorts IS NULL OR CAST(a.cohorts AS text) = '' THEN '[]'::jsonb
              ELSE CAST(a.cohorts AS jsonb)
            END
          ) AS cohort_entry
          WHERE cohort_entry->>'cohortId' IN (:...cohortIds)
            AND (
              COALESCE((cohort_entry->>'m')::int, 0) +
              COALESCE((cohort_entry->>'w')::int, 0) +
              COALESCE((cohort_entry->>'d')::int, 0)
            ) > 0
        )`,
        { cohortIds: filters.cohortIds },
      );
    }
    if (filters?.executionStatuses?.length) {
      const executionStatuses = this.normalizeExecutionStatuses(filters.executionStatuses);
      if (executionStatuses?.length) {
        qb.andWhere('a.executionStatus IN (:...executionStatuses)', {
          executionStatuses,
        });
      }
    }
    await this.applyClosureStateFilter(qb, filters);
    this.applyWeekdayFilter(qb, filters?.weekdays);
    if (typeof filters?.hasNotes !== 'undefined') {
      if (filters.hasNotes) qb.andWhere("a.notes IS NOT NULL AND TRIM(a.notes) <> ''");
      else qb.andWhere("(a.notes IS NULL OR TRIM(a.notes) = '')");
    }
    if (typeof filters?.participantsMin === 'number') {
      qb.andWhere('a.countTotal >= :pMin', { pMin: filters.participantsMin });
    }
    if (typeof filters?.participantsMax === 'number') {
      qb.andWhere('a.countTotal <= :pMax', { pMax: filters.participantsMax });
    }
    if (typeof filters?.durationMin === 'number') {
      qb.andWhere('a.durationMinutes >= :dMin', { dMin: filters.durationMin });
    }
    if (typeof filters?.durationMax === 'number') {
      qb.andWhere('a.durationMinutes <= :dMax', { dMax: filters.durationMax });
    }

    const dir = filters?.order?.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    qb.orderBy('a.date', dir as 'ASC' | 'DESC').addOrderBy('a.startTime', dir as 'ASC' | 'DESC').addOrderBy('a.id', 'ASC');
    return qb;
  }

  private usesPostgresCohortQuery(): boolean {
    const dbType = String(process.env.DB_TYPE || 'postgres').toLowerCase();
    return dbType === 'postgres' || dbType === 'postgresql';
  }

  private matchesSelectedCohorts(
    activity: Pick<Activity, 'cohorts'>,
    cohortIds?: string[],
  ): boolean {
    if (!Array.isArray(cohortIds) || cohortIds.length === 0) return true;
    if (!Array.isArray(activity.cohorts) || activity.cohorts.length === 0) return false;

    return cohortIds.some((cohortId) =>
      activity.cohorts.some((entry) => {
        if (!entry || entry.cohortId !== cohortId) return false;
        const total = Number(entry.m || 0) + Number(entry.w || 0) + Number(entry.d || 0);
        return total > 0;
      }),
    );
  }

  private getWeekdayExpression(column: string) {
    const dbType = this.activityRepository.manager.dataSource.options.type;
    if (dbType === 'postgres') {
      return `CAST(EXTRACT(DOW FROM ${column}) AS integer)`;
    }
    return `CAST(strftime('%w', ${column}) AS integer)`;
  }

  private applyWeekdayFilter(qb: SelectQueryBuilder<Activity>, weekdays?: number[]) {
    if (!Array.isArray(weekdays) || weekdays.length === 0) return;
    qb.andWhere(`${this.getWeekdayExpression('a.date')} IN (:...weekdays)`, { weekdays });
  }


  private normalizeExecutionStatuses(values?: string[] | null): ActivityExecutionStatus[] | undefined {
    if (!Array.isArray(values) || values.length === 0) return undefined;

    const normalized = Array.from(
      new Set(values.map((value) => normalizeExecutionStatus(value))),
    );

    return normalized.length > 0 ? normalized : undefined;
  }

  private normalizeClosureState(value?: string | null): ClosureStateFilter | undefined {
    return value === 'closed' || value === 'open' ? value : undefined;
  }

  private async applyClosureStateFilter(
    qb: SelectQueryBuilder<Activity>,
    filters?: Pick<ActivityListFilters, 'from' | 'to' | 'orgId' | 'orgIds' | 'closureState'>,
  ) {
    const closureState = this.normalizeClosureState(filters?.closureState);
    if (!closureState) return;

    const closedDates = await this.orgs.getClosedDatesForOrganizations(
      filters?.orgId,
      filters?.orgIds,
      filters?.from,
      filters?.to,
    );

    if (closureState === 'closed') {
      if (closedDates.length === 0) {
        qb.andWhere('1 = 0');
        return;
      }
      qb.andWhere('a.date IN (:...closedDates)', { closedDates });
      return;
    }

    if (closedDates.length > 0) {
      qb.andWhere('a.date NOT IN (:...closedDates)', { closedDates });
    }
  }
}
