import { api } from './api';

import type { AppLocale } from '@/i18n/locales';

export interface OrgDto {
  id: string;
  name: string;
  parentId?: string | null;
  path?: string | null;
  taxonomySettings?: Partial<OrgTaxonomySettingsSnapshot['settings']> | null;
  childTaxonomyDefaults?: Partial<OrgChildTaxonomyDefaults> | null;
  defaultLocale?: AppLocale;
  bannerUrl?: string | null;
  brandColor?: string | null;
  bannerPosition?: number | null;
  processesEnabled?: boolean;
  logbookEnabled?: boolean;
  surveysEnabled?: boolean;
}

export interface OrganizationBrandingUpdate {
  bannerUrl?: string | null;
  brandColor?: string | null;
  bannerPosition?: number | null;
}

interface OrgTaxonomyTypeSetting {
  allowOwn: boolean;
  inheritedIds: string[];
  inheritAll: boolean;
}

interface OrgChildTaxonomyDefaults {
  categories: OrgTaxonomyTypeSetting;
  tags: OrgTaxonomyTypeSetting;
  cohorts: OrgTaxonomyTypeSetting;
  visitorFeatures: OrgTaxonomyTypeSetting;
  allowChildAdminOverrides: boolean;
}

interface VisibleTaxonomyItem {
  id: string;
  name: string;
  color?: string | null;
  orgId?: string | null;
  sourceOrgId?: string | null;
  sourceOrgName?: string | null;
  isInherited?: boolean;
  canManage?: boolean;
  inheritToChildren?: boolean;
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
    categories: OrgTaxonomyTypeSetting;
    tags: OrgTaxonomyTypeSetting;
    cohorts: OrgTaxonomyTypeSetting;
    visitorFeatures: OrgTaxonomyTypeSetting;
  };
  settingsSource: {
    categories: { mode: 'explicit' | 'default' | 'legacy'; sourceOrgId: string | null; sourceOrgName: string | null };
    tags: { mode: 'explicit' | 'default' | 'legacy'; sourceOrgId: string | null; sourceOrgName: string | null };
    cohorts: { mode: 'explicit' | 'default' | 'legacy'; sourceOrgId: string | null; sourceOrgName: string | null };
    visitorFeatures: { mode: 'explicit' | 'default' | 'legacy'; sourceOrgId: string | null; sourceOrgName: string | null };
  };
  fallbackSettings: {
    categories: OrgTaxonomyTypeSetting;
    tags: OrgTaxonomyTypeSetting;
    cohorts: OrgTaxonomyTypeSetting;
    visitorFeatures: OrgTaxonomyTypeSetting;
  };
  fallbackSource: {
    categories: { mode: 'default' | 'legacy'; sourceOrgId: string | null; sourceOrgName: string | null };
    tags: { mode: 'default' | 'legacy'; sourceOrgId: string | null; sourceOrgName: string | null };
    cohorts: { mode: 'default' | 'legacy'; sourceOrgId: string | null; sourceOrgName: string | null };
    visitorFeatures: { mode: 'default' | 'legacy'; sourceOrgId: string | null; sourceOrgName: string | null };
  };
  childDefaults: OrgChildTaxonomyDefaults;
  ownAdminPolicy: {
    allowChildAdminOverrides: boolean;
    sourceOrgId: string | null;
    sourceOrgName: string | null;
  };
  permissions: {
    canEditSelf: boolean;
    canEditChildDefaults: boolean;
  };
  access: {
    categories: { canCreateOwn: boolean };
    tags: { canCreateOwn: boolean };
    cohorts: { canCreateOwn: boolean };
    visitorFeatures: { canCreateOwn: boolean };
  };
  parentOptions: {
    categories: VisibleTaxonomyItem[];
    tags: VisibleTaxonomyItem[];
    cohorts: Array<VisibleTaxonomyItem & { minAge?: number; maxAge?: number }>;
    visitorFeatures: VisibleTaxonomyItem[];
  };
  childDefaultOptions: {
    categories: VisibleTaxonomyItem[];
    tags: VisibleTaxonomyItem[];
    cohorts: Array<VisibleTaxonomyItem & { minAge?: number; maxAge?: number }>;
    visitorFeatures: VisibleTaxonomyItem[];
  };
}

interface OrgTaxonomySettingsUpdatePayload {
  settings?: OrgTaxonomySettingsSnapshot['settings'] | null;
  childDefaults?: OrgTaxonomySettingsSnapshot['childDefaults'] | null;
}

export interface OrgMoveImpactItem {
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
    categories: OrgMoveImpactItem[];
    tags: OrgMoveImpactItem[];
    cohorts: OrgMoveImpactItem[];
    visitorFeatures: OrgMoveImpactItem[];
  };
  gained: {
    categories: OrgMoveImpactItem[];
    tags: OrgMoveImpactItem[];
    cohorts: OrgMoveImpactItem[];
    visitorFeatures: OrgMoveImpactItem[];
  };
  activityConflicts: {
    categories: { activities: number; items: OrgMoveImpactItem[] };
    tags: { activities: number; items: OrgMoveImpactItem[] };
    cohorts: { activities: number; items: OrgMoveImpactItem[] };
    visitorFeatures: { activities: number; items: OrgMoveImpactItem[] };
  };
  projectConflicts: {
    categories: { projects: number; items: OrgMoveImpactItem[] };
  };
}

export async function listOrgs(): Promise<OrgDto[]> {
  const res = await api.get<OrgDto[]>('/orgs');
  return res.data;
}

/** Explicitly assigned organisations for the current non-superadmin user. */
export async function listAccessibleOrgs(): Promise<OrgDto[]> {
  const res = await api.get<OrgDto[]>('/orgs/subtree');
  return res.data;
}

export async function createOrgApi(name: string, parentId?: string | null): Promise<OrgDto> {
  const res = await api.post<OrgDto>('/orgs', { name, parentId: typeof parentId === 'undefined' ? undefined : parentId });
  return res.data;
}

export async function updateOrgDefaultLocale(orgId: string, locale: AppLocale): Promise<OrgDto> {
  const res = await api.patch<OrgDto>(`/orgs/${orgId}/default-locale`, { locale });
  return res.data;
}

export async function updateOrgBranding(
  orgId: string,
  branding: OrganizationBrandingUpdate,
): Promise<OrgDto> {
  const res = await api.patch<OrgDto>(`/orgs/${orgId}/branding`, branding);
  return res.data;
}

export async function updateOrgProcessesEnabled(orgId: string, enabled: boolean): Promise<OrgDto> {
  const res = await api.patch<OrgDto>(`/orgs/${orgId}/processes-enabled`, { enabled });
  return res.data;
}

export async function uploadOrganizationBanner(file: File): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  form.append('variant', 'organization-banner');
  const res = await api.post<{ url: string }>('/uploads/images', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.url;
}

export type InviteUserResult = {
  invitationSent: true;
  emailQueued: boolean;
  outcome?: 'invited' | 'resent' | 'access_added' | 'already_member';
  user: {
    id: string;
    email: string;
    name: string;
    role: 'superadmin' | 'org_admin' | 'editor' | 'user';
    orgId: string | null;
  };
};

// The server prioritizes the request scope over the organisation in the form.
function provisioningScope(orgId?: string | null) {
  return orgId ? { headers: { 'X-Org-Scope': orgId } } : undefined;
}

export async function inviteUserApi(payload: { email: string; message?: string; name?: string; role?: 'org_admin' | 'editor' | 'user'; orgId?: string|null }): Promise<InviteUserResult> {
  const res = await api.post<InviteUserResult>(
    '/auth/invite',
    { ...payload, message: payload.message?.trim() || undefined },
    provisioningScope(payload.orgId),
  );
  return res.data;
}

export type CreateLocalUserResult = {
  id: string;
  email: string;
  name: string;
  role: 'superadmin' | 'org_admin' | 'editor' | 'user';
  orgId: string;
  mustChangePassword: true;
};

export async function createLocalUserApi(payload: {
  email: string;
  name?: string;
  role?: 'org_admin' | 'editor' | 'user';
  orgId: string;
  temporaryPassword: string;
}): Promise<CreateLocalUserResult> {
  const res = await api.post<CreateLocalUserResult>('/auth/local-user', payload, provisioningScope(payload.orgId));
  return res.data;
}

export async function acceptInviteApi(token: string, password: string, termsAccepted: boolean) {
  const res = await api.post('/auth/accept-invite', { token, password, termsAccepted });
  return res.data as { access_token: string; refresh_csrf_token: string };
}

export async function listUsersByOrg(orgId: string, includeSubtree = false) {
  const res = await api.get('/orgs/' + orgId + '/users', { params: { includeSubtree } });
  return res.data as Array<{ id: string; email: string; name: string; role: string; orgId?: string | null }>;
}

export async function previewMoveOrgApi(id: string, parentId: string | null) {
  const res = await api.post<OrgMovePreview>(`/orgs/${id}/move-preview`, { parentId });
  return res.data;
}

export async function moveOrgWithConfirmationApi(id: string, parentId: string | null, force: boolean) {
  const res = await api.patch<OrgDto>(`/orgs/${id}/move`, { parentId, force });
  return res.data;
}

export async function getOrgTaxonomySettings(orgId: string) {
  const res = await api.get<OrgTaxonomySettingsSnapshot>(`/orgs/${orgId}/taxonomy-settings`);
  return res.data;
}

export async function updateOrgTaxonomySettings(orgId: string, payload: OrgTaxonomySettingsUpdatePayload) {
  const res = await api.patch<OrgTaxonomySettingsSnapshot>(`/orgs/${orgId}/taxonomy-settings`, payload);
  return res.data;
}

// Delete an organization (superadmin only). Returns { ok: true } on success.
export async function deleteOrgApi(id: string): Promise<{ ok: true }> {
  const res = await api.delete(`/orgs/${id}`);
  return res.data as { ok: true };
}

// --- Opening Hours ---
export interface DayOpeningHours {
  open: boolean;
  from?: string; // HH:mm format
  to?: string;   // HH:mm format
}

export interface OpeningHours {
  monday: DayOpeningHours;
  tuesday: DayOpeningHours;
  wednesday: DayOpeningHours;
  thursday: DayOpeningHours;
  friday: DayOpeningHours;
  saturday: DayOpeningHours;
  sunday: DayOpeningHours;
}

export interface OrganizationClosureDay {
  date: string;
  from?: string | null;
  to?: string | null;
}

export type OrganizationClosureStateFilter = 'closed' | 'open';

export const DEFAULT_OPENING_HOURS: OpeningHours = {
  monday:    { open: false, from: '08:00', to: '17:00' },
  tuesday:   { open: false, from: '08:00', to: '17:00' },
  wednesday: { open: false, from: '08:00', to: '17:00' },
  thursday:  { open: false, from: '08:00', to: '17:00' },
  friday:    { open: false, from: '08:00', to: '17:00' },
  saturday:  { open: false, from: '08:00', to: '17:00' },
  sunday:    { open: false, from: '08:00', to: '17:00' },
};

export async function getOpeningHours(orgId: string): Promise<OpeningHours | null> {
  const res = await api.get<OpeningHours | null>(`/orgs/${orgId}/opening-hours`);
  return res.data;
}

export async function updateOpeningHours(orgId: string, hours: OpeningHours): Promise<OpeningHours> {
  const res = await api.patch<OpeningHours>(`/orgs/${orgId}/opening-hours`, hours);
  return res.data;
}

export async function getClosureDays(
  orgId: string,
  params?: { from?: string; to?: string },
): Promise<OrganizationClosureDay[]> {
  const res = await api.get<OrganizationClosureDay[]>(`/orgs/${orgId}/closure-days`, { params });
  return res.data;
}

export async function upsertClosureDay(
  orgId: string,
  date: string,
  payload: Pick<OrganizationClosureDay, 'from' | 'to'>,
): Promise<OrganizationClosureDay[]> {
  const res = await api.patch<OrganizationClosureDay[]>(`/orgs/${orgId}/closure-days/${date}`, payload);
  return res.data;
}

export async function deleteClosureDay(orgId: string, date: string): Promise<OrganizationClosureDay[]> {
  const res = await api.delete<OrganizationClosureDay[]>(`/orgs/${orgId}/closure-days/${date}`);
  return res.data;
}
