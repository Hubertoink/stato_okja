import { api } from './api';
import type { Role } from './auth';

export interface UserDto {
  id: string;
  email: string;
  name: string;
  role: Role;
  isGlobalSuperadmin?: boolean;
  accountStatus?: 'active' | 'invited';
  additionalMemberships?: DirectoryMembership[];
  orgId?: string | null;
  org?: { id: string; name: string } | null;
}

export type UserOrganizationMembership = {
  orgId: string;
  orgName: string;
  role: Exclude<Role, 'superadmin'>;
  status: 'active' | 'disabled';
};

export type DirectoryMembership = Pick<UserOrganizationMembership, 'orgId' | 'orgName' | 'role'>;

// The global directory has one record per access. A scoped response already
// puts the active organisation first and only includes permitted extra roles.
export function groupDirectoryUsers(rows: UserDto[]): UserDto[] {
  const people = new Map<string, UserDto>();
  for (const row of rows) {
    const person = people.get(row.id);
    if (!person) {
      people.set(row.id, { ...row, additionalMemberships: [] });
    } else if (row.orgId && row.orgId !== person.orgId && row.role !== 'superadmin') {
      person.additionalMemberships?.push({
        orgId: row.orgId, orgName: row.org?.name || row.orgId, role: row.role,
      });
    }
  }
  return [...people.values()];
}

export async function fetchUsers(): Promise<UserDto[]> {
  const res = await api.get<UserDto[]>('/users');
  return res.data;
}

export async function resendUserInvitation(userId: string, message?: string): Promise<void> {
  await api.post(`/auth/users/${userId}/resend-invite`, { message });
}

export async function fetchGlobalUsers(): Promise<UserDto[]> {
  const res = await api.get<UserDto[]>('/users/directory');
  return groupDirectoryUsers(res.data);
}

export async function fetchUserMemberships(userId: string): Promise<UserOrganizationMembership[]> {
  const res = await api.get<UserOrganizationMembership[]>(`/users/${userId}/memberships`);
  return res.data;
}

export async function updateUserApi(
  id: string,
  patch: { role?: Exclude<Role, 'superadmin'>; orgId?: string | null },
) {
  await api.patch(`/users/${id}`, patch);
}

export async function removeUserApi(id: string) {
  await api.delete(`/users/${id}`);
}

/** Deletes the account globally; only available to a superadmin in global scope. */
export async function deleteUserAccountApi(id: string) {
  await api.delete(`/users/${id}/account`);
}

/** Entzieht nur den Zugang zu einer Organisation, nicht das Benutzerkonto. */
export async function removeUserMembershipApi(id: string, orgId: string) {
  await api.delete(`/users/${id}/memberships/${orgId}`);
}
