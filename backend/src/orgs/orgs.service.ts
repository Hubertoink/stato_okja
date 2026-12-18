import { writeMemberships } from '../users/membership-write';
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import {
  Organization,
  OrganizationClosureDay,
  OpeningHours,
  OrganizationChildTaxonomyDefaults,
  OrganizationTaxonomySettings,
  OrganizationTaxonomySettingsUpdatePayload,
  OrganizationTaxonomyType,
  OrganizationTaxonomyTypeSetting,
} from './entities/organization.entity';
import { Location } from '../locations/entities/location.entity';
import { Category } from '../taxonomy/entities/category.entity';
import { Tag } from '../taxonomy/entities/tag.entity';
import { Cohort } from '../taxonomy/entities/cohort.entity';
import { VisitorFeature } from '../taxonomy/entities/visitor-feature.entity';
import { Activity } from '../activities/entities/activity.entity';
import { Project } from '../projects/entities/project.entity';
import { type SupportedLocale, User } from '../users/entities/user.entity';
import { OrganizationMembership } from '../users/entities/organization-membership.entity';

const SUBTREE_CACHE_TTL_MS = 10_000;
const ORGANIZATION_BANNER_URL_PATTERN = /^\/uploads\/images\/[a-z0-9][a-z0-9_.-]*$/i;
type SubtreeCacheEntry = { expiresAt: number; ids: string[] };
type TaxonomyRecord = Category | Tag | Cohort | VisitorFeature;
type TaxonomySettingMap<T> = Record<OrganizationTaxonomyType, T>;
type NormalizedTaxonomySetting = { allowOwn: boolean; inheritedIds: string[]; inheritAll: boolean };
type NormalizedChildTaxonomyDefaults = {
  categories: NormalizedTaxonomySetting;
  tags: NormalizedTaxonomySetting;
  cohorts: NormalizedTaxonomySetting;
  visitorFeatures: NormalizedTaxonomySetting;
  allowChildAdminOverrides: boolean;
};
type ResolvedTaxonomySetting = {
  setting: NormalizedTaxonomySetting;
  mode: 'explicit' | 'default' | 'legacy';
  sourceOrgId: string | null;
  sourceOrgName: string | null;
};
type OrgAdminPolicy = {
  allowChildAdminOverrides: boolean;
  sourceOrgId: string | null;
  sourceOrgName: string | null;
};
type TaxonomyConfigPermissions = {
  canView: boolean;
  canEditSelf: boolean;
  canEditChildDefaults: boolean;
};
type OrgTaxonomyConfigContext = {
  orgs: Organization[];
  orgMap: Map<string, Organization>;
  org: Organization;
  permissions: TaxonomyConfigPermissions;
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
const TAXONOMY_KINDS: OrganizationTaxonomyType[] = ['categories', 'tags', 'cohorts', 'visitorFeatures'];

export interface VisibleTaxonomyMeta {
  sourceOrgId: string | null;
  sourceOrgName: string | null;
  isInherited: boolean;
  canManage: boolean;
}

export interface TaxonomyAccessMap {
  categories: { canCreateOwn: boolean };
  tags: { canCreateOwn: boolean };
  cohorts: { canCreateOwn: boolean };
  visitorFeatures: { canCreateOwn: boolean };
}

export interface OrgTaxonomySettingsSnapshot {
  orgId: string;
  orgName: string;
  parentId: string | null;
  parentName: string | null;
  hasExplicitSettings: boolean;
  hasChildDefaults: boolean;
  childCount: number;
  directChildCount: number;
  descendantCount: number;
  settings: {
    categories: NormalizedTaxonomySetting;
    tags: NormalizedTaxonomySetting;
    cohorts: NormalizedTaxonomySetting;
    visitorFeatures: NormalizedTaxonomySetting;
  };
  settingsSource: {
    categories: Omit<ResolvedTaxonomySetting, 'setting'>;
    tags: Omit<ResolvedTaxonomySetting, 'setting'>;
    cohorts: Omit<ResolvedTaxonomySetting, 'setting'>;
    visitorFeatures: Omit<ResolvedTaxonomySetting, 'setting'>;
  };
  fallbackSettings: {
    categories: NormalizedTaxonomySetting;
    tags: NormalizedTaxonomySetting;
    cohorts: NormalizedTaxonomySetting;
    visitorFeatures: NormalizedTaxonomySetting;
  };
  fallbackSource: {
    categories: Omit<ResolvedTaxonomySetting, 'setting'>;
    tags: Omit<ResolvedTaxonomySetting, 'setting'>;
    cohorts: Omit<ResolvedTaxonomySetting, 'setting'>;
    visitorFeatures: Omit<ResolvedTaxonomySetting, 'setting'>;
  };
  childDefaults: {
    categories: NormalizedTaxonomySetting;
    tags: NormalizedTaxonomySetting;
    cohorts: NormalizedTaxonomySetting;
    visitorFeatures: NormalizedTaxonomySetting;
    allowChildAdminOverrides: boolean;
  };
  ownAdminPolicy: OrgAdminPolicy;
  permissions: {
    canEditSelf: boolean;
    canEditChildDefaults: boolean;
  };
  access: TaxonomyAccessMap;
  parentOptions: {
    categories: Array<Category & VisibleTaxonomyMeta>;
    tags: Array<Tag & VisibleTaxonomyMeta>;
    cohorts: Array<Cohort & VisibleTaxonomyMeta>;
    visitorFeatures: Array<VisitorFeature & VisibleTaxonomyMeta>;
  };
  childDefaultOptions: {
    categories: Array<Category & VisibleTaxonomyMeta>;
    tags: Array<Tag & VisibleTaxonomyMeta>;
    cohorts: Array<Cohort & VisibleTaxonomyMeta>;
    visitorFeatures: Array<VisitorFeature & VisibleTaxonomyMeta>;
  };
}

interface MoveImpactItem {
  id: string;
  name: string;
  sourceOrgId: string | null;
  sourceOrgName: string | null;
}

export interface OrgMovePreview {
  currentParentId: string | null;
  newParentId: string | null;
  affectedOrgs: number;
  requiresConfirmation: boolean;
  resetNotice: string;
  lost: {
    categories: MoveImpactItem[];
    tags: MoveImpactItem[];
    cohorts: MoveImpactItem[];
    visitorFeatures: MoveImpactItem[];
  };
  gained: {
    categories: MoveImpactItem[];
    tags: MoveImpactItem[];
    cohorts: MoveImpactItem[];
    visitorFeatures: MoveImpactItem[];
  };
  activityConflicts: {
    categories: { activities: number; items: MoveImpactItem[] };
    tags: { activities: number; items: MoveImpactItem[] };
    cohorts: { activities: number; items: MoveImpactItem[] };
    visitorFeatures: { activities: number; items: MoveImpactItem[] };
  };
  projectConflicts: {
    categories: { projects: number; items: MoveImpactItem[] };
  };
}

@Injectable()
export class OrgsService {
  private readonly subtreeCache = new Map<string, SubtreeCacheEntry>();

  constructor(
    @InjectRepository(Organization) private readonly repo: Repository<Organization>,
    @InjectRepository(Location) private readonly locations: Repository<Location>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectRepository(Tag) private readonly tags: Repository<Tag>,
    @InjectRepository(Cohort) private readonly cohorts: Repository<Cohort>,
    @InjectRepository(VisitorFeature) private readonly visitorFeatures: Repository<VisitorFeature>,
    @InjectRepository(Activity) private readonly activities: Repository<Activity>,
    @InjectRepository(Project) private readonly projects: Repository<Project>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(OrganizationMembership)
    private readonly memberships?: Repository<OrganizationMembership>,
  ) {}

  async getActiveMembership(userId: string, orgId: string) {
    if (!this.memberships) return null;
    return this.memberships.findOne({
      where: { userId, orgId, status: 'active' },
      relations: { organization: true },
    });
  }

  async listActiveMemberships(userId: string) {
    if (!this.memberships) return [];
    return this.memberships.find({
      where: { userId, status: 'active' },
      relations: { organization: true },
      order: { createdAt: 'ASC' },
    });
  }

  findUsersByOrg(orgId: string | null) {
    const where = orgId ? { orgId } : { orgId: IsNull() };
    return this.users.find({ where, relations: { org: true } });
  }

  findUsersByOrgIds(orgIds: string[]) {
    if (!orgIds.length) return Promise.resolve([]);
    return this.users.find({ where: { orgId: In(orgIds) }, relations: { org: true } });
  }

  async findMembershipUsersByOrgIds(orgIds: string[]) {
    if (!this.memberships || !orgIds.length) return [] as User[];
    const memberships = await this.memberships.find({
      where: { orgId: In(orgIds), status: 'active' },
      relations: { user: true, organization: true },
    });
    return memberships.map((membership) => ({
      ...membership.user,
      orgId: membership.orgId,
      role: membership.role,
      org: membership.organization,
    }));
  }

  async updateDefaultLocale(id: string, locale: SupportedLocale) {
    const org = await this.repo.findOne({ where: { id } });
    if (!org) throw new BadRequestException('Organization not found');
    org.defaultLocale = locale;
    return this.repo.save(org);
  }

  async updateBranding(
    id: string,
    branding: {
      bannerUrl?: string | null;
      brandColor?: string | null;
      bannerPosition?: number | null;
    },
  ) {
    const org = await this.repo.findOne({ where: { id } });
    if (!org) throw new BadRequestException('Organisation nicht gefunden');

    if (typeof branding.bannerUrl !== 'undefined') {
      if (branding.bannerUrl !== null && !ORGANIZATION_BANNER_URL_PATTERN.test(branding.bannerUrl)) {
        throw new BadRequestException('Ungültiger Organisationsbanner');
      }
      org.bannerUrl = branding.bannerUrl;
    }
    if (typeof branding.brandColor !== 'undefined') org.brandColor = branding.brandColor;
    if (typeof branding.bannerPosition !== 'undefined') org.bannerPosition = branding.bannerPosition;

    return this.repo.save(org);
  }

  async updateProcessesEnabled(id: string, enabled: boolean) {
    return this.updateModule(id, 'processes', enabled);
  }

  async updateModule(id: string, module: 'processes' | 'logbook' | 'surveys', enabled: boolean) {
    const column = `${module}Enabled` as const;
    const result = await this.repo.update(id, { [column]: enabled });
    if (!result.affected) throw new BadRequestException('Organisation nicht gefunden');
    return this.repo.findOneByOrFail({ id });
  }

  async moduleAccess(id: string | null) {
    const org = id ? await this.repo.findOne({
      where: { id },
      select: { id: true, processesEnabled: true, logbookEnabled: true, surveysEnabled: true },
    }) : null;
    return {
      orgId: id,
      processes: org?.processesEnabled === true,
      logbook: org?.logbookEnabled === true,
      surveys: org?.surveysEnabled === true,
    };
  }

  async isProcessesEnabled(id: string | null): Promise<boolean> {
    if (!id) return false;
    const org = await this.repo.findOne({ where: { id }, select: { id: true, processesEnabled: true } });
    return org?.processesEnabled === true;
  }

  private clearSubtreeCache() {
    this.subtreeCache.clear();
  }

  private dedupeIds(ids?: string[] | null): string[] {
    return Array.from(new Set((ids || []).filter((id): id is string => typeof id === 'string' && id.trim().length > 0)));
  }

  private normalizeTaxonomySetting(setting?: OrganizationTaxonomyTypeSetting | null): NormalizedTaxonomySetting {
    return {
      allowOwn: typeof setting?.allowOwn === 'boolean' ? setting.allowOwn : true,
      inheritedIds: this.dedupeIds(setting?.inheritedIds),
      inheritAll: setting?.inheritAll === true,
    };
  }

  private normalizeTaxonomySettings(settings?: OrganizationTaxonomySettings | null) {
    return {
      categories: this.normalizeTaxonomySetting(settings?.categories),
      tags: this.normalizeTaxonomySetting(settings?.tags),
      cohorts: this.normalizeTaxonomySetting(settings?.cohorts),
      visitorFeatures: this.normalizeTaxonomySetting(settings?.visitorFeatures),
    };
  }

  private normalizeChildTaxonomyDefaults(settings?: OrganizationChildTaxonomyDefaults | null): NormalizedChildTaxonomyDefaults {
    const normalized = this.normalizeTaxonomySettings(settings);
    return {
      ...normalized,
      allowChildAdminOverrides: settings?.allowChildAdminOverrides !== false,
    };
  }

  private sortTaxonomies<T extends TaxonomyRecord>(kind: OrganizationTaxonomyType, items: T[]): T[] {
    const copy = [...items];
    copy.sort((left, right) => {
      if (kind === 'cohorts') {
        const a = left as Cohort;
        const b = right as Cohort;
        if ((a.sortOrder ?? 0) !== (b.sortOrder ?? 0)) return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
        if (a.minAge !== b.minAge) return a.minAge - b.minAge;
      }
      return (left.name || '').localeCompare(right.name || '', 'de');
    });
    return copy;
  }

  private toOrgMap(orgs: Organization[]): Map<string, Organization> {
    return new Map(orgs.map((org) => [org.id, org]));
  }

  private getSourceOrgName(orgMap: Map<string, Organization>, sourceOrgId: string | null): string | null {
    if (!sourceOrgId) return null;
    return orgMap.get(sourceOrgId)?.name || null;
  }

  private groupTaxonomiesByOrg<T extends { orgId: string | null }>(items: T[]): Map<string | null, T[]> {
    const grouped = new Map<string | null, T[]>();
    for (const item of items) {
      const key = item.orgId ?? null;
      const bucket = grouped.get(key) || [];
      bucket.push(item);
      grouped.set(key, bucket);
    }
    return grouped;
  }

  private getLegacyInheritedIds(kind: OrganizationTaxonomyType, parentVisible: TaxonomyRecord[]): string[] {
    if (kind !== 'cohorts') return [];
    return parentVisible
      .filter((item): item is Cohort => item instanceof Cohort || 'inheritToChildren' in item)
      .filter((item) => item.inheritToChildren)
      .map((item) => item.id);
  }

  private resolveTaxonomySettingFromData(
    kind: OrganizationTaxonomyType,
    org: Organization,
    orgMap: Map<string, Organization>,
  ): ResolvedTaxonomySetting {
    const explicit = org.taxonomySettings?.[kind];
    if (typeof explicit !== 'undefined') {
      return {
        setting: this.normalizeTaxonomySetting(explicit),
        mode: 'explicit',
        sourceOrgId: org.id,
        sourceOrgName: org.name,
      };
    }

    const inheritedDefault = this.resolveInheritedTaxonomyDefault(kind, org, orgMap);
    if (inheritedDefault) return inheritedDefault;

    return {
      setting: this.normalizeTaxonomySetting(undefined),
      mode: 'legacy',
      sourceOrgId: null,
      sourceOrgName: null,
    };
  }

  private resolveFallbackTaxonomySettingFromData(
    kind: OrganizationTaxonomyType,
    org: Organization,
    orgMap: Map<string, Organization>,
  ): ResolvedTaxonomySetting {
    const inheritedDefault = this.resolveInheritedTaxonomyDefault(kind, org, orgMap);
    if (inheritedDefault) return inheritedDefault;

    return {
      setting: this.normalizeTaxonomySetting(undefined),
      mode: 'legacy',
      sourceOrgId: null,
      sourceOrgName: null,
    };
  }

  private resolveInheritedTaxonomyDefault(
    kind: OrganizationTaxonomyType,
    org: Organization,
    orgMap: Map<string, Organization>,
  ): ResolvedTaxonomySetting | null {
    let currentParentId = org.parentId ?? null;
    while (currentParentId) {
      const parent = orgMap.get(currentParentId);
      if (!parent) break;
      if (parent.childTaxonomyDefaults) {
        const parentDefaults = this.normalizeChildTaxonomyDefaults(parent.childTaxonomyDefaults);
        return {
          setting: parentDefaults[kind],
          mode: 'default',
          sourceOrgId: parent.id,
          sourceOrgName: parent.name,
        };
      }
      currentParentId = parent.parentId ?? null;
    }

    return null;
  }

  private resolveVisibleTaxonomiesFromData<T extends TaxonomyRecord>(
    kind: OrganizationTaxonomyType,
    orgId: string,
    orgMap: Map<string, Organization>,
    grouped: Map<string | null, T[]>,
    cache: Map<string, T[]>,
  ): T[] {
    const cached = cache.get(orgId);
    if (cached) return cached;

    const org = orgMap.get(orgId);
    if (!org) return [];

    const own = grouped.get(orgId) || [];
    if (!org.parentId) {
      const sorted = this.sortTaxonomies(kind, own);
      cache.set(orgId, sorted);
      return sorted;
    }

    const parentVisible = this.resolveVisibleTaxonomiesFromData(kind, org.parentId, orgMap, grouped, cache);
    const resolved = this.resolveTaxonomySettingFromData(kind, org, orgMap);
    const inheritAll = resolved.setting.inheritAll;
    const selectedIds = inheritAll
      ? null
      : resolved.mode === 'legacy'
        ? new Set(this.getLegacyInheritedIds(kind, parentVisible))
        : new Set(this.dedupeIds(resolved.setting.inheritedIds));

    const inherited = inheritAll
      ? parentVisible
      : parentVisible.filter((item) => selectedIds?.has(item.id));
    const visible = new Map<string, T>();
    for (const item of inherited) {
      // A project belongs to one organization and cannot be selected in a child.
      if (kind === 'visitorFeatures' && 'projectId' in item && item.projectId) continue;
      visible.set(item.id, item);
    }
    for (const item of own) visible.set(item.id, item);

    const sorted = this.sortTaxonomies(kind, Array.from(visible.values()));
    cache.set(orgId, sorted);
    return sorted;
  }

  private async loadTaxonomies(kind: OrganizationTaxonomyType): Promise<TaxonomyRecord[]> {
    if (kind === 'categories') return this.categories.find({ order: { name: 'ASC' } });
    if (kind === 'tags') return this.tags.find({ order: { name: 'ASC' } });
    if (kind === 'visitorFeatures') return this.visitorFeatures.find({ order: { name: 'ASC' } });
    return this.cohorts.find({ order: { sortOrder: 'ASC', minAge: 'ASC' } });
  }

  private decorateVisibleTaxonomies<T extends TaxonomyRecord>(
    items: T[],
    currentOrgId: string | null,
    orgMap: Map<string, Organization>,
    canManageOwn: boolean,
  ): Array<T & VisibleTaxonomyMeta> {
    return items.map((item) => ({
      ...item,
      sourceOrgId: item.orgId ?? null,
      sourceOrgName: this.getSourceOrgName(orgMap, item.orgId ?? null),
      isInherited: (item.orgId ?? null) !== currentOrgId,
      canManage: (item.orgId ?? null) === currentOrgId && canManageOwn,
    }));
  }

  private async listVisibleTaxonomiesForOrg(kind: OrganizationTaxonomyType, orgId?: string | null): Promise<Array<TaxonomyRecord & VisibleTaxonomyMeta>> {
    const items = await this.loadTaxonomies(kind);
    if (typeof orgId === 'undefined') {
      const orgMap = this.toOrgMap(await this.repo.find());
      return this.decorateVisibleTaxonomies(items, null, orgMap, true);
    }

    if (orgId === null) {
      const globalItems = items.filter((item) => (item.orgId ?? null) === null);
      const orgMap = this.toOrgMap(await this.repo.find());
      return this.decorateVisibleTaxonomies(this.sortTaxonomies(kind, globalItems), null, orgMap, true);
    }

    const orgs = await this.repo.find();
    const orgMap = this.toOrgMap(orgs);
    const grouped = this.groupTaxonomiesByOrg(items);
    const resolved = this.resolveVisibleTaxonomiesFromData(kind, orgId, orgMap, grouped, new Map());
    const scopedOrg = orgMap.get(orgId);
    const canManageOwn = scopedOrg
      ? this.resolveTaxonomySettingFromData(kind, scopedOrg, orgMap).setting.allowOwn
      : false;
    return this.decorateVisibleTaxonomies(resolved, orgId, orgMap, canManageOwn);
  }

  async listVisibleCategoriesForOrg(orgId?: string | null) {
    return this.listVisibleTaxonomiesForOrg('categories', orgId) as Promise<Array<Category & VisibleTaxonomyMeta>>;
  }

  async listVisibleTagsForOrg(orgId?: string | null) {
    return this.listVisibleTaxonomiesForOrg('tags', orgId) as Promise<Array<Tag & VisibleTaxonomyMeta>>;
  }

  async listVisibleVisitorFeaturesForOrg(orgId: string | null) {
    return this.listVisibleTaxonomiesForOrg('visitorFeatures', orgId) as Promise<Array<VisitorFeature & VisibleTaxonomyMeta>>;
  }

  async listVisibleCohortsForOrg(orgId?: string | null) {
    return this.listVisibleTaxonomiesForOrg('cohorts', orgId) as Promise<Array<Cohort & VisibleTaxonomyMeta>>;
  }

  private emptyTaxonomyIdSets(): TaxonomySettingMap<Set<string>> {
    return {
      categories: new Set<string>(),
      tags: new Set<string>(),
      cohorts: new Set<string>(),
      visitorFeatures: new Set<string>(),
    };
  }

  private async getVisibleTaxonomyIdSets(orgId: string): Promise<TaxonomySettingMap<Set<string>>> {
    const [categories, tags, cohorts, visitorFeatures] = await Promise.all([
      this.listVisibleCategoriesForOrg(orgId),
      this.listVisibleTagsForOrg(orgId),
      this.listVisibleCohortsForOrg(orgId),
      this.listVisibleVisitorFeaturesForOrg(orgId),
    ]);

    return {
      categories: new Set(categories.map((item) => item.id)),
      tags: new Set(tags.map((item) => item.id)),
      cohorts: new Set(cohorts.map((item) => item.id)),
      visitorFeatures: new Set(visitorFeatures.filter(item => !item.projectId).map((item) => item.id)),
    };
  }

  private assertInheritedTaxonomyIdsVisible(
    settings: TaxonomySettingMap<NormalizedTaxonomySetting>,
    visible: TaxonomySettingMap<Set<string>>,
    messages: TaxonomySettingMap<string>,
  ) {
    for (const kind of TAXONOMY_KINDS) {
      if (settings[kind].inheritAll) continue;

      for (const id of settings[kind].inheritedIds) {
        if (!visible[kind].has(id)) throw new BadRequestException(messages[kind]);
      }
    }
  }

  async getVisibleTaxonomyIdsForOrg(orgId: string | null, kind: OrganizationTaxonomyType): Promise<string[]> {
    const visible = await this.listVisibleTaxonomiesForOrg(kind, orgId);
    return visible.map((item) => item.id);
  }

  async canCreateOwnTaxonomy(orgId: string | null, kind: OrganizationTaxonomyType): Promise<boolean> {
    if (orgId === null) return true;
    const orgs = await this.repo.find();
    const orgMap = this.toOrgMap(orgs);
    const org = orgMap.get(orgId);
    if (!org) return false;
    return this.resolveTaxonomySettingFromData(kind, org, orgMap).setting.allowOwn;
  }

  async getTaxonomyAccessForOrg(orgId: string | null): Promise<TaxonomyAccessMap> {
    return {
      categories: { canCreateOwn: await this.canCreateOwnTaxonomy(orgId, 'categories') },
      tags: { canCreateOwn: await this.canCreateOwnTaxonomy(orgId, 'tags') },
      cohorts: { canCreateOwn: await this.canCreateOwnTaxonomy(orgId, 'cohorts') },
      visitorFeatures: { canCreateOwn: await this.canCreateOwnTaxonomy(orgId, 'visitorFeatures') },
    };
  }

  async assertTaxonomyIdsVisibleForOrg(orgId: string | null, kind: OrganizationTaxonomyType, ids: string[]) {
    const uniqueIds = this.dedupeIds(ids);
    if (!uniqueIds.length) return;
    const visibleIds = new Set(await this.getVisibleTaxonomyIdsForOrg(orgId, kind));
    if (uniqueIds.some((id) => !visibleIds.has(id))) {
      throw new BadRequestException(`Nicht erlaubte ${kind} für diese Organisation.`);
    }
  }

  private getCurrentSubtreeIdsFromOrgs(root: Organization, orgs: Organization[]): string[] {
    const path = root.path || root.id;
    return orgs
      .filter((org) => org.id === root.id || (org.path || org.id).startsWith(`${path}/`))
      .map((org) => org.id);
  }

  private buildChildrenMap(orgs: Map<string, Organization>): Map<string | null, Organization[]> {
    const children = new Map<string | null, Organization[]>();
    for (const org of orgs.values()) {
      const key = org.parentId ?? null;
      const bucket = children.get(key) || [];
      bucket.push(org);
      children.set(key, bucket);
    }
    return children;
  }

  private getSubtreeIdsFromMap(rootId: string, orgs: Map<string, Organization>): string[] {
    const childrenMap = this.buildChildrenMap(orgs);
    const result: string[] = [];
    const stack = [rootId];
    while (stack.length > 0) {
      const current = stack.pop()!;
      result.push(current);
      for (const child of childrenMap.get(current) || []) stack.push(child.id);
    }
    return result;
  }

  private toMoveImpactItems(items: TaxonomyRecord[], orgMap: Map<string, Organization>): MoveImpactItem[] {
    return items.map((item) => ({
      id: item.id,
      name: item.name,
      sourceOrgId: item.orgId ?? null,
      sourceOrgName: this.getSourceOrgName(orgMap, item.orgId ?? null),
    }));
  }

  private async assertCanManageOrgTaxonomyConfig(org: Organization, actor: { role: string; orgId?: string | null }) {
    const permissions = this.getTaxonomyConfigPermissions(org, actor, this.toOrgMap(await this.repo.find()));
    if (!permissions.canView) {
      throw new ForbiddenException('Org-Admins können nur die eigene Organisation und direkte Unterorganisationen konfigurieren');
    }
  }

  private resolveOwnAdminPolicyForOrg(org: Organization, orgMap: Map<string, Organization>): OrgAdminPolicy {
    if (!org.parentId) {
      return {
        allowChildAdminOverrides: true,
        sourceOrgId: null,
        sourceOrgName: null,
      };
    }

    const parent = orgMap.get(org.parentId);
    if (!parent) {
      return {
        allowChildAdminOverrides: true,
        sourceOrgId: null,
        sourceOrgName: null,
      };
    }

    if (!parent.childTaxonomyDefaults) {
      return {
        allowChildAdminOverrides: true,
        sourceOrgId: parent.id,
        sourceOrgName: parent.name,
      };
    }

    const normalizedDefaults = this.normalizeChildTaxonomyDefaults(parent.childTaxonomyDefaults);
    return {
      allowChildAdminOverrides: normalizedDefaults.allowChildAdminOverrides,
      sourceOrgId: parent.id,
      sourceOrgName: parent.name,
    };
  }

  private getTaxonomyConfigPermissions(
    org: Organization,
    actor: { role: string; orgId?: string | null },
    orgMap: Map<string, Organization>,
  ): TaxonomyConfigPermissions {
    if (actor.role === 'superadmin') {
      return { canView: true, canEditSelf: true, canEditChildDefaults: true };
    }

    const actorOrgId = actor.orgId ?? null;
    if (!actorOrgId) {
      return { canView: false, canEditSelf: false, canEditChildDefaults: false };
    }

    if (org.id === actorOrgId) {
      const ownPolicy = this.resolveOwnAdminPolicyForOrg(org, orgMap);
      return {
        canView: true,
        canEditSelf: ownPolicy.allowChildAdminOverrides,
        canEditChildDefaults: ownPolicy.allowChildAdminOverrides,
      };
    }

    return { canView: false, canEditSelf: false, canEditChildDefaults: false };
  }

  private async getTaxonomyConfigContext(
    orgId: string,
    actor: { role: string; orgId?: string | null },
  ): Promise<OrgTaxonomyConfigContext> {
    const orgs = await this.repo.find();
    const orgMap = this.toOrgMap(orgs);
    const org = orgMap.get(orgId);
    if (!org) throw new BadRequestException('Organisation nicht gefunden');

    const permissions = this.getTaxonomyConfigPermissions(org, actor, orgMap);
    if (!permissions.canView) {
      throw new ForbiddenException('Organisation ist nicht als Mitgliedschaft zugewiesen');
    }

    return { orgs, orgMap, org, permissions };
  }

  findAll() { return this.repo.find(); }

  async create(name: string, parentId?: string | null, initialAdminId?: string) {
    const created = await writeMemberships(this.repo.manager, async write => {
      const organizations = write.manager.getRepository(Organization);
      const locations = write.manager.getRepository(this.locations.target);
      const parent = parentId ? await organizations.findOneBy({ id: parentId }) : null;
      if (parentId && !parent) throw new BadRequestException('Übergeordnete Organisation nicht gefunden');
      const organization = await organizations.save(organizations.create({
        name, parentId: parent?.id ?? null, taxonomySettings: null, childTaxonomyDefaults: null,
      }));
      const path = parent?.path ? `${parent.path}/${organization.id}` : organization.id;
      await organizations.update({ id: organization.id }, { path });
      await locations.save(locations.create({ name, active: true, orgId: organization.id }));
      if (initialAdminId) {
        const user = await write.account(initialAdminId);
        await write.grant(user, organization.id, 'org_admin');
      }
      return { ...organization, path } as Organization;
    });
    this.clearSubtreeCache();
    return created;
  }

  /** Organization hierarchy for administrative views. Data access uses exact membership scopes. */
  async getSubtreeOrgIds(rootId: string) {
    const cached = this.subtreeCache.get(rootId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.ids;
    }

    const root = await this.repo.findOne({ where: { id: rootId } });
    if (!root) return [] as string[];
    const pathPrefix = root.path || root.id;
    const rows = await this.repo
      .createQueryBuilder('org')
      .select('org.id', 'id')
      .where('org.id = :rootId', { rootId })
      .orWhere('org.path LIKE :pathPrefix', { pathPrefix: `${pathPrefix}/%` })
      .getRawMany<{ id: string }>();
    const ids = rows.map((row) => row.id);
    this.subtreeCache.set(rootId, { ids, expiresAt: Date.now() + SUBTREE_CACHE_TTL_MS });
    return ids;
  }

  async getAncestorOrgIds(id: string) {
    const org = await this.repo.findOne({ where: { id } });
    if (!org) return [] as string[];
    const path = org.path || org.id;
    return path.split('/').filter(Boolean);
  }

  async getChildTaxonomySettingsScoped(
    orgId: string,
    actor: { role: string; orgId?: string | null },
  ): Promise<OrgTaxonomySettingsSnapshot> {
    const { orgs, orgMap, org, permissions } = await this.getTaxonomyConfigContext(orgId, actor);

    const parent = org.parentId ? orgMap.get(org.parentId) : null;
    const ownAdminPolicy = this.resolveOwnAdminPolicyForOrg(org, orgMap);
    const resolvedSettings = {
      categories: this.resolveTaxonomySettingFromData('categories', org, orgMap),
      tags: this.resolveTaxonomySettingFromData('tags', org, orgMap),
      cohorts: this.resolveTaxonomySettingFromData('cohorts', org, orgMap),
      visitorFeatures: this.resolveTaxonomySettingFromData('visitorFeatures', org, orgMap),
    };
    const fallbackSettings = {
      categories: this.resolveFallbackTaxonomySettingFromData('categories', org, orgMap),
      tags: this.resolveFallbackTaxonomySettingFromData('tags', org, orgMap),
      cohorts: this.resolveFallbackTaxonomySettingFromData('cohorts', org, orgMap),
      visitorFeatures: this.resolveFallbackTaxonomySettingFromData('visitorFeatures', org, orgMap),
    };
    const settings = {
      categories: resolvedSettings.categories.setting,
      tags: resolvedSettings.tags.setting,
      cohorts: resolvedSettings.cohorts.setting,
      visitorFeatures: resolvedSettings.visitorFeatures.setting,
    };
    const access = await this.getTaxonomyAccessForOrg(org.id);
    const directChildCount = orgs.filter((candidate) => candidate.parentId === org.id).length;
    const descendantCount = this.getSubtreeIdsFromMap(org.id, orgMap).length - 1;

    return {
      orgId: org.id,
      orgName: org.name,
      parentId: org.parentId,
      parentName: parent?.name || null,
      hasExplicitSettings: !!org.taxonomySettings,
      hasChildDefaults: !!org.childTaxonomyDefaults,
      childCount: descendantCount,
      directChildCount,
      descendantCount,
      settings,
      settingsSource: {
        categories: { mode: resolvedSettings.categories.mode, sourceOrgId: resolvedSettings.categories.sourceOrgId, sourceOrgName: resolvedSettings.categories.sourceOrgName },
        tags: { mode: resolvedSettings.tags.mode, sourceOrgId: resolvedSettings.tags.sourceOrgId, sourceOrgName: resolvedSettings.tags.sourceOrgName },
        cohorts: { mode: resolvedSettings.cohorts.mode, sourceOrgId: resolvedSettings.cohorts.sourceOrgId, sourceOrgName: resolvedSettings.cohorts.sourceOrgName },
        visitorFeatures: { mode: resolvedSettings.visitorFeatures.mode, sourceOrgId: resolvedSettings.visitorFeatures.sourceOrgId, sourceOrgName: resolvedSettings.visitorFeatures.sourceOrgName },
      },
      fallbackSettings: {
        categories: fallbackSettings.categories.setting,
        tags: fallbackSettings.tags.setting,
        cohorts: fallbackSettings.cohorts.setting,
        visitorFeatures: fallbackSettings.visitorFeatures.setting,
      },
      fallbackSource: {
        categories: { mode: fallbackSettings.categories.mode, sourceOrgId: fallbackSettings.categories.sourceOrgId, sourceOrgName: fallbackSettings.categories.sourceOrgName },
        tags: { mode: fallbackSettings.tags.mode, sourceOrgId: fallbackSettings.tags.sourceOrgId, sourceOrgName: fallbackSettings.tags.sourceOrgName },
        cohorts: { mode: fallbackSettings.cohorts.mode, sourceOrgId: fallbackSettings.cohorts.sourceOrgId, sourceOrgName: fallbackSettings.cohorts.sourceOrgName },
        visitorFeatures: { mode: fallbackSettings.visitorFeatures.mode, sourceOrgId: fallbackSettings.visitorFeatures.sourceOrgId, sourceOrgName: fallbackSettings.visitorFeatures.sourceOrgName },
      },
      childDefaults: this.normalizeChildTaxonomyDefaults(org.childTaxonomyDefaults),
      ownAdminPolicy,
      permissions: {
        canEditSelf: permissions.canEditSelf,
        canEditChildDefaults: permissions.canEditChildDefaults,
      },
      access,
      parentOptions: {
        categories: org.parentId ? await this.listVisibleCategoriesForOrg(org.parentId) : [],
        tags: org.parentId ? await this.listVisibleTagsForOrg(org.parentId) : [],
        cohorts: org.parentId ? await this.listVisibleCohortsForOrg(org.parentId) : [],
        visitorFeatures: org.parentId ? (await this.listVisibleVisitorFeaturesForOrg(org.parentId)).filter(item => !item.projectId) : [],
      },
      childDefaultOptions: {
        categories: await this.listVisibleCategoriesForOrg(org.id),
        tags: await this.listVisibleTagsForOrg(org.id),
        cohorts: await this.listVisibleCohortsForOrg(org.id),
        visitorFeatures: (await this.listVisibleVisitorFeaturesForOrg(org.id)).filter(item => !item.projectId),
      },
    };
  }

  async updateOrgTaxonomySettingsScoped(
    orgId: string,
    payload: OrganizationTaxonomySettingsUpdatePayload,
    actor: { role: string; orgId?: string | null },
  ): Promise<OrgTaxonomySettingsSnapshot> {
    const { org, permissions } = await this.getTaxonomyConfigContext(orgId, actor);
    if (typeof payload.settings !== 'undefined' && !permissions.canEditSelf) {
      throw new ForbiddenException('Die übergeordnete Organisation hat Änderungen an den Vererbungsregeln für diese Organisation gesperrt');
    }
    if (typeof payload.childDefaults !== 'undefined' && !permissions.canEditChildDefaults) {
      throw new ForbiddenException('Die übergeordnete Organisation hat Änderungen an den Vererbungsregeln für diese Organisation gesperrt');
    }

    if (typeof payload.settings !== 'undefined') {
      if (payload.settings === null) {
        org.taxonomySettings = null;
      } else {
        const normalized = this.normalizeTaxonomySettings(payload.settings);
        const normalizedSettings = !org.parentId
          ? {
              categories: { ...normalized.categories, inheritAll: false, inheritedIds: [] },
              tags: { ...normalized.tags, inheritAll: false, inheritedIds: [] },
              cohorts: { ...normalized.cohorts, inheritAll: false, inheritedIds: [] },
              visitorFeatures: { ...normalized.visitorFeatures, inheritAll: false, inheritedIds: [] },
            }
          : normalized;

        const parentVisible = org.parentId
          ? await this.getVisibleTaxonomyIdSets(org.parentId)
          : this.emptyTaxonomyIdSets();

        this.assertInheritedTaxonomyIdsVisible(normalizedSettings, parentVisible, {
          categories: 'Ungültige Kategorien-Vererbung',
          tags: 'Ungültige Tags-Vererbung',
          cohorts: 'Ungültige Kohorten-Vererbung',
          visitorFeatures: 'Ungültige Besuchermerkmal-Vererbung',
        });

        org.taxonomySettings = normalizedSettings;
      }
    }

    if (typeof payload.childDefaults !== 'undefined') {
      if (payload.childDefaults === null) {
        org.childTaxonomyDefaults = null;
      } else {
        const normalizedChildDefaults = this.normalizeChildTaxonomyDefaults(payload.childDefaults);
        const ownVisible = await this.getVisibleTaxonomyIdSets(org.id);

        this.assertInheritedTaxonomyIdsVisible(normalizedChildDefaults, ownVisible, {
          categories: 'Ungültige Kategorien-Standardvererbung',
          tags: 'Ungültige Tags-Standardvererbung',
          cohorts: 'Ungültige Kohorten-Standardvererbung',
          visitorFeatures: 'Ungültige Besuchermerkmal-Standardvererbung',
        });

        org.childTaxonomyDefaults = normalizedChildDefaults;
      }
    }

    await this.repo.save(org);
    return this.getChildTaxonomySettingsScoped(orgId, actor);
  }

  async previewMoveOrg(id: string, newParentId: string | null): Promise<OrgMovePreview> {
    const orgs = await this.repo.find();
    const current = orgs.find((org) => org.id === id);
    if (!current) throw new BadRequestException('Organisation nicht gefunden');
    if (newParentId === null) throw new BadRequestException('Verschieben auf die oberste Ebene ist nicht erlaubt');
    if (newParentId === id) throw new BadRequestException('Organisation kann nicht auf sich selbst verschoben werden');
    if ((current.parentId ?? null) === newParentId) throw new BadRequestException('Organisation ist bereits dieser Organisation zugeordnet');

    const currentMap = this.toOrgMap(orgs);
    const subtreeIds = this.getCurrentSubtreeIdsFromOrgs(current, orgs);
    if (newParentId && subtreeIds.includes(newParentId)) {
      throw new BadRequestException('Organisation kann nicht in die eigene Unterstruktur verschoben werden');
    }

    const newParent = newParentId ? currentMap.get(newParentId) : null;
    if (newParentId && !newParent) throw new BadRequestException('Ziel-Organisation nicht gefunden');

    const categoryItems = await this.categories.find({ order: { name: 'ASC' } });
    const tagItems = await this.tags.find({ order: { name: 'ASC' } });
    const cohortItems = await this.cohorts.find({ order: { sortOrder: 'ASC', minAge: 'ASC' } });
    const visitorFeatureItems = await this.visitorFeatures.find();

    const currentCategoriesByOrg = new Map<string, Category[]>();
    const currentTagsByOrg = new Map<string, Tag[]>();
    const currentCohortsByOrg = new Map<string, Cohort[]>();
    const currentVisitorFeaturesByOrg = new Map<string, VisitorFeature[]>();
    for (const orgId of subtreeIds) {
      currentCategoriesByOrg.set(orgId, await this.listVisibleCategoriesForOrg(orgId));
      currentTagsByOrg.set(orgId, await this.listVisibleTagsForOrg(orgId));
      currentCohortsByOrg.set(orgId, await this.listVisibleCohortsForOrg(orgId));
      currentVisitorFeaturesByOrg.set(orgId, await this.listVisibleVisitorFeaturesForOrg(orgId));
    }

    const simulatedMap = new Map<string, Organization>(
      Array.from(currentMap.entries()).map(([orgId, org]) => [orgId, { ...org } as Organization]),
    );
    const moving = simulatedMap.get(id)!;
    moving.parentId = newParentId;
    moving.taxonomySettings = null;

    const categoryGrouped = this.groupTaxonomiesByOrg(categoryItems);
    const tagGrouped = this.groupTaxonomiesByOrg(tagItems);
    const cohortGrouped = this.groupTaxonomiesByOrg(cohortItems);
    const visitorFeatureGrouped = this.groupTaxonomiesByOrg(visitorFeatureItems);
    const afterCategoriesByOrg = new Map<string, Category[]>();
    const afterTagsByOrg = new Map<string, Tag[]>();
    const afterCohortsByOrg = new Map<string, Cohort[]>();
    const afterVisitorFeaturesByOrg = new Map<string, VisitorFeature[]>();
    const categoryCache = new Map<string, Category[]>();
    const tagCache = new Map<string, Tag[]>();
    const cohortCache = new Map<string, Cohort[]>();
    const visitorFeatureCache = new Map<string, VisitorFeature[]>();
    for (const orgId of subtreeIds) {
      afterCategoriesByOrg.set(orgId, this.resolveVisibleTaxonomiesFromData('categories', orgId, simulatedMap, categoryGrouped, categoryCache));
      afterTagsByOrg.set(orgId, this.resolveVisibleTaxonomiesFromData('tags', orgId, simulatedMap, tagGrouped, tagCache));
      afterCohortsByOrg.set(orgId, this.resolveVisibleTaxonomiesFromData('cohorts', orgId, simulatedMap, cohortGrouped, cohortCache));
      afterVisitorFeaturesByOrg.set(orgId, this.resolveVisibleTaxonomiesFromData('visitorFeatures', orgId, simulatedMap, visitorFeatureGrouped, visitorFeatureCache));
    }

    const lostCategoryIds = new Set<string>();
    const gainedCategoryIds = new Set<string>();
    const lostTagIds = new Set<string>();
    const gainedTagIds = new Set<string>();
    const lostCohortIds = new Set<string>();
    const lostVisitorFeatureIds = new Set<string>();
    const gainedCohortIds = new Set<string>();
    const gainedVisitorFeatureIds = new Set<string>();

    for (const orgId of subtreeIds) {
      const beforeCategoryIds = new Set((currentCategoriesByOrg.get(orgId) || []).map((item) => item.id));
      const afterCategoryIds = new Set((afterCategoriesByOrg.get(orgId) || []).map((item) => item.id));
      const beforeTagIds = new Set((currentTagsByOrg.get(orgId) || []).map((item) => item.id));
      const afterTagIds = new Set((afterTagsByOrg.get(orgId) || []).map((item) => item.id));
      const beforeCohortIds = new Set((currentCohortsByOrg.get(orgId) || []).map((item) => item.id));
      const beforeVisitorFeatureIds = new Set((currentVisitorFeaturesByOrg.get(orgId) || []).map((item) => item.id));
      const afterCohortIds = new Set((afterCohortsByOrg.get(orgId) || []).map((item) => item.id));
      const afterVisitorFeatureIds = new Set((afterVisitorFeaturesByOrg.get(orgId) || []).map((item) => item.id));

      for (const itemId of beforeCategoryIds) if (!afterCategoryIds.has(itemId)) lostCategoryIds.add(itemId);
      for (const itemId of afterCategoryIds) if (!beforeCategoryIds.has(itemId)) gainedCategoryIds.add(itemId);
      for (const itemId of beforeTagIds) if (!afterTagIds.has(itemId)) lostTagIds.add(itemId);
      for (const itemId of afterTagIds) if (!beforeTagIds.has(itemId)) gainedTagIds.add(itemId);
      for (const itemId of beforeCohortIds) if (!afterCohortIds.has(itemId)) lostCohortIds.add(itemId);
      for (const itemId of beforeVisitorFeatureIds) if (!afterVisitorFeatureIds.has(itemId)) lostVisitorFeatureIds.add(itemId);
      for (const itemId of afterCohortIds) if (!beforeCohortIds.has(itemId)) gainedCohortIds.add(itemId);
      for (const itemId of afterVisitorFeatureIds) if (!beforeVisitorFeatureIds.has(itemId)) gainedVisitorFeatureIds.add(itemId);
    }

    const subtreeSet = new Set(subtreeIds);
    const activities = subtreeIds.length
      ? await this.activities.find({ where: { orgId: In(subtreeIds) } })
      : [];
    const projects = subtreeIds.length
      ? await this.projects.find({ where: { orgId: In(subtreeIds) } })
      : [];

    const activityConflictActivities = {
      categories: new Set<string>(),
      tags: new Set<string>(),
      cohorts: new Set<string>(),
      visitorFeatures: new Set<string>(),
    };
    const activityConflictItems = {
      categories: new Set<string>(),
      tags: new Set<string>(),
      cohorts: new Set<string>(),
      visitorFeatures: new Set<string>(),
    };

    for (const activity of activities) {
      const orgId = activity.orgId ?? null;
      if (!orgId || !subtreeSet.has(orgId)) continue;

      const allowedCategories = new Set((afterCategoriesByOrg.get(orgId) || []).map((item) => item.id));
      const allowedTags = new Set((afterTagsByOrg.get(orgId) || []).map((item) => item.id));
      const allowedCohorts = new Set((afterCohortsByOrg.get(orgId) || []).map((item) => item.id));
      const allowedVisitorFeatures = new Set((afterVisitorFeaturesByOrg.get(orgId) || []).map((item) => item.id));

      for (const category of activity.categories || []) {
        if (!allowedCategories.has(category.id)) {
          activityConflictActivities.categories.add(activity.id);
          activityConflictItems.categories.add(category.id);
        }
      }
      for (const tag of activity.tags || []) {
        if (!allowedTags.has(tag.id)) {
          activityConflictActivities.tags.add(activity.id);
          activityConflictItems.tags.add(tag.id);
        }
      }
      for (const cohort of activity.cohorts || []) {
        if (!allowedCohorts.has(cohort.cohortId)) {
          activityConflictActivities.cohorts.add(activity.id);
          activityConflictItems.cohorts.add(cohort.cohortId);
        }
      }
      for (const entry of activity.visitorFeatures || []) {
        if (!allowedVisitorFeatures.has(entry.featureId)) {
          activityConflictActivities.visitorFeatures.add(activity.id);
          activityConflictItems.visitorFeatures.add(entry.featureId);
        }
      }
    }

    const projectConflictProjects = new Set<string>();
    const projectConflictItems = new Set<string>();
    for (const project of projects) {
      const orgId = project.orgId ?? null;
      if (!orgId || !subtreeSet.has(orgId)) continue;
      const allowedCategories = new Set((afterCategoriesByOrg.get(orgId) || []).map((item) => item.id));
      for (const category of project.categories || []) {
        if (!allowedCategories.has(category.id)) {
          projectConflictProjects.add(project.id);
          projectConflictItems.add(category.id);
        }
      }
    }

    return {
      currentParentId: current.parentId ?? null,
      newParentId,
      affectedOrgs: subtreeIds.length,
      requiresConfirmation:
        lostCategoryIds.size > 0 ||
        gainedCategoryIds.size > 0 ||
        lostTagIds.size > 0 ||
        gainedTagIds.size > 0 ||
        lostCohortIds.size > 0 ||
        lostVisitorFeatureIds.size > 0 ||
        gainedCohortIds.size > 0 ||
        gainedVisitorFeatureIds.size > 0 ||
        activityConflictActivities.categories.size > 0 ||
        activityConflictActivities.tags.size > 0 ||
        activityConflictActivities.cohorts.size > 0 ||
        activityConflictActivities.visitorFeatures.size > 0 ||
        projectConflictProjects.size > 0,
      resetNotice: 'Die Vererbungsregeln der verschobenen Organisation werden auf Standard zurückgesetzt.',
      lost: {
        categories: this.toMoveImpactItems(categoryItems.filter((item) => lostCategoryIds.has(item.id)), currentMap),
        tags: this.toMoveImpactItems(tagItems.filter((item) => lostTagIds.has(item.id)), currentMap),
        cohorts: this.toMoveImpactItems(cohortItems.filter((item) => lostCohortIds.has(item.id)), currentMap),
        visitorFeatures: this.toMoveImpactItems(visitorFeatureItems.filter((item) => lostVisitorFeatureIds.has(item.id)), currentMap),
      },
      gained: {
        categories: this.toMoveImpactItems(categoryItems.filter((item) => gainedCategoryIds.has(item.id)), currentMap),
        tags: this.toMoveImpactItems(tagItems.filter((item) => gainedTagIds.has(item.id)), currentMap),
        cohorts: this.toMoveImpactItems(cohortItems.filter((item) => gainedCohortIds.has(item.id)), currentMap),
        visitorFeatures: this.toMoveImpactItems(visitorFeatureItems.filter((item) => gainedVisitorFeatureIds.has(item.id)), currentMap),
      },
      activityConflicts: {
        categories: {
          activities: activityConflictActivities.categories.size,
          items: this.toMoveImpactItems(categoryItems.filter((item) => activityConflictItems.categories.has(item.id)), currentMap),
        },
        tags: {
          activities: activityConflictActivities.tags.size,
          items: this.toMoveImpactItems(tagItems.filter((item) => activityConflictItems.tags.has(item.id)), currentMap),
        },
        cohorts: {
          activities: activityConflictActivities.cohorts.size,
          items: this.toMoveImpactItems(cohortItems.filter((item) => activityConflictItems.cohorts.has(item.id)), currentMap),
        },
        visitorFeatures: {
          activities: activityConflictActivities.visitorFeatures.size,
          items: this.toMoveImpactItems(visitorFeatureItems.filter((item) => activityConflictItems.visitorFeatures.has(item.id)), currentMap),
        },
      },
      projectConflicts: {
        categories: {
          projects: projectConflictProjects.size,
          items: this.toMoveImpactItems(categoryItems.filter((item) => projectConflictItems.has(item.id)), currentMap),
        },
      },
    };
  }

  async moveOrg(id: string, newParentId: string | null, force: boolean = false) {
    const preview = await this.previewMoveOrg(id, newParentId);
    if (preview.requiresConfirmation && !force) {
      throw new BadRequestException({
        message: 'Verschieben erfordert Bestätigung',
        code: 'ORG_MOVE_REQUIRES_CONFIRMATION',
        preview,
      });
    }

    const org = await this.repo.findOne({ where: { id } });
    if (!org) return null;
    const parent = newParentId ? await this.repo.findOne({ where: { id: newParentId } }) : null;
    const oldPath = org.path || org.id;
    org.parentId = parent?.id ?? null;
    org.taxonomySettings = null;
    await this.repo.save(org);

    const newPath = parent?.path ? `${parent.path}/${org.id}` : org.id;
    await this.repo.update({ id: org.id }, { path: newPath, taxonomySettings: null });
    for (const child of await this.repo.find()) {
      if (child.id === org.id) continue;
      const path = child.path || child.id;
      if (path.startsWith(`${oldPath}/`)) {
        const suffix = path.substring(oldPath.length + 1);
        await this.repo.update({ id: child.id }, { path: `${newPath}/${suffix}` });
      }
    }
    this.clearSubtreeCache();
    return this.repo.findOne({ where: { id } });
  }

  /**
   * Remove an organization if it has no child organizations.
   * Returns true if removed, false if blocked (e.g., has children or not found).
   */
  async removeOrg(id: string): Promise<boolean> {
    const org = await this.repo.findOne({ where: { id } });
    if (!org) return false;
    const all = await this.repo.find();
    const path = org.path || org.id;
    const hasChildren = all.some(o => (o.path || o.id).startsWith(path + '/') );
    if (hasChildren) return false;
    await this.repo.delete({ id });
    this.clearSubtreeCache();
    return true;
  }

  async getOpeningHours(id: string): Promise<OpeningHours | null> {
    const org = await this.repo.findOne({ where: { id } });
    return org?.openingHours || null;
  }

  async updateOpeningHours(id: string, openingHours: OpeningHours): Promise<OpeningHours | null> {
    await this.repo.update({ id }, { openingHours });
    const org = await this.repo.findOne({ where: { id } });
    return org?.openingHours || null;
  }

  private normalizeClosureTime(value?: string | null): string | null {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return TIME_RE.test(trimmed) ? trimmed : null;
  }

  private normalizeClosureDay(value?: Partial<OrganizationClosureDay> | null): OrganizationClosureDay | null {
    if (!value || typeof value.date !== 'string') return null;
    const date = value.date.trim();
    if (!ISO_DATE_RE.test(date)) return null;

    const from = this.normalizeClosureTime(value.from ?? null);
    const to = this.normalizeClosureTime(value.to ?? null);

    return {
      date,
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    };
  }

  private normalizeClosureDays(values?: Array<Partial<OrganizationClosureDay> | null> | null): OrganizationClosureDay[] {
    if (!Array.isArray(values) || values.length === 0) return [];

    const byDate = new Map<string, OrganizationClosureDay>();
    for (const value of values) {
      const normalized = this.normalizeClosureDay(value);
      if (!normalized) continue;
      byDate.set(normalized.date, normalized);
    }

    return Array.from(byDate.values()).sort((left, right) => left.date.localeCompare(right.date));
  }

  private filterClosureDays(values: OrganizationClosureDay[], from?: string, to?: string): OrganizationClosureDay[] {
    return values.filter((value) => {
      if (from && value.date < from) return false;
      if (to && value.date > to) return false;
      return true;
    });
  }

  async getClosureDays(id: string, from?: string, to?: string): Promise<OrganizationClosureDay[]> {
    const org = await this.repo.findOne({ where: { id } });
    const closureDays = this.normalizeClosureDays(org?.closureDays);
    return this.filterClosureDays(closureDays, from, to);
  }

  async upsertClosureDay(id: string, value: Partial<OrganizationClosureDay>): Promise<OrganizationClosureDay[]> {
    const normalized = this.normalizeClosureDay(value);
    if (!normalized) {
      throw new BadRequestException('Ungültiger Schließtag');
    }

    const org = await this.repo.findOne({ where: { id } });
    if (!org) throw new BadRequestException('Organisation nicht gefunden');

    const closureDays = this.normalizeClosureDays(org.closureDays);
    const next = this.normalizeClosureDays([
      ...closureDays.filter((entry) => entry.date !== normalized.date),
      normalized,
    ]);

    await this.repo.update({ id }, { closureDays: next });
    return next;
  }

  async removeClosureDay(id: string, date: string): Promise<OrganizationClosureDay[]> {
    if (!ISO_DATE_RE.test(date)) {
      throw new BadRequestException('Ungültiges Datum');
    }

    const org = await this.repo.findOne({ where: { id } });
    if (!org) throw new BadRequestException('Organisation nicht gefunden');

    const next = this.normalizeClosureDays(org.closureDays).filter((entry) => entry.date !== date);
    await this.repo.update({ id }, { closureDays: next.length > 0 ? next : null });
    return next;
  }

  async getClosedDatesForOrganizations(
    orgId?: string | null,
    orgIds?: string[],
    from?: string,
    to?: string,
  ): Promise<string[]> {
    if (Array.isArray(orgIds) && orgIds.length === 0) return [];
    if (typeof orgId !== 'string' && (!Array.isArray(orgIds) || orgIds.length === 0)) return [];

    const orgs = Array.isArray(orgIds) && orgIds.length > 0
      ? await this.repo.find({ where: { id: In(orgIds) } })
      : await this.repo.find({ where: { id: orgId as string } });

    const dates = new Set<string>();
    for (const org of orgs) {
      const closureDays = this.filterClosureDays(this.normalizeClosureDays(org.closureDays), from, to);
      for (const closureDay of closureDays) {
        dates.add(closureDay.date);
      }
    }

    return Array.from(dates).sort((left, right) => left.localeCompare(right));
  }
}
