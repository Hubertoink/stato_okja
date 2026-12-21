import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { OrgsService } from '../orgs/orgs.service';
import type { Repository } from 'typeorm';
import type { User } from './entities/user.entity';
import type { OrganizationMembership } from './entities/organization-membership.entity';

describe('UsersController global directory', () => {
  let controller: UsersController;
  const service = {
    findAllActiveMembershipUsers: jest.fn(async () => [
      {
        id: 'user-1',
        email: 'user@example.org',
        name: 'Example User',
        role: 'editor',
        orgId: 'org-1',
        org: { id: 'org-1', name: 'Example Organisation' },
        membershipId: 'membership-1',
        passwordHash: 'must-not-leak',
      },
    ]),
    findAll: jest.fn(async () => [
      {
        id: 'user-1',
        email: 'user@example.org',
        name: 'Example User',
        role: 'user',
        orgId: 'org-1',
        org: { id: 'org-1', name: 'Example Organisation' },
        passwordHash: 'must-not-leak',
      },
    ]),
    findById: jest.fn(),
    findByMembershipOrg: jest.fn(),
    additionalMemberships: jest.fn(),
    findMembership: jest.fn(),
    addMembership: jest.fn(),
    removeAccount: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: service },
        { provide: OrgsService, useValue: {} },
      ],
    }).compile();

    controller = module.get(UsersController);
    jest.clearAllMocks();
  });

  it('lists all users only in the explicit superadmin area', async () => {
    const result = await controller.directory({
      user: { role: 'superadmin' },
      effectiveOrgId: null,
    });

    expect(service.findAllActiveMembershipUsers).toHaveBeenCalledTimes(1);
    expect(service.findAll).toHaveBeenCalledTimes(1);
    expect(result).toEqual([
      expect.objectContaining({
        id: 'user-1',
        orgId: 'org-1',
        org: { id: 'org-1', name: 'Example Organisation' },
      }),
    ]);
    expect(result[0]).not.toHaveProperty('passwordHash');
    expect(result[0]).toHaveProperty('accountStatus', 'active');
  });

  it('distinguishes the global account role from the organization role in both managed directories', async () => {
    const organization = { id: 'org-1', name: 'Beispielorganisation' };
    const accounts = [
      { id: 'global-admin', name: 'Systemverwaltung', role: 'superadmin', email: 'system@example.test' },
      { id: 'member', name: 'Mitglied', role: 'org_admin', email: 'member@example.test' },
    ];
    const rows = accounts.map(user => ({
      id: 'membership-' + user.id, orgId: organization.id, organization, user, role: 'user',
    }));
    const service = new UsersService(
      { find: async () => accounts } as unknown as Repository<User>,
      { find: async () => rows } as unknown as Repository<OrganizationMembership>,
    );
    const lists = new UsersController(service, {} as OrgsService);
    for (const result of [
      await lists.directory({ user: { role: 'superadmin' }, effectiveOrgId: null }),
      await lists.list({ user: { role: 'org_admin' }, effectiveOrgId: organization.id }),
    ]) {
      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({ id: 'global-admin', isGlobalSuperadmin: true, role: 'user', org: organization });
      expect(result[1]).toMatchObject({ id: 'member', isGlobalSuperadmin: false, role: 'user', org: organization });
    }
  });

  it('only loads other accesses for superadmins, for the accounts in scope', async () => {
    const user = { id: 'm', email: 'm@example.org', name: 'Member', role: 'editor', orgId: 'north' };
    const extra = [{ orgId: 'west', orgName: 'West', role: 'user' }];
    service.findByMembershipOrg.mockResolvedValue([user]);
    service.additionalMemberships.mockResolvedValue(new Map([['m', extra]]));
    const scoped = (role: string) => controller.list({ user: { role }, effectiveOrgId: 'north' });
    expect((await scoped('org_admin'))[0]).not.toHaveProperty('additionalMemberships');
    expect(service.additionalMemberships).not.toHaveBeenCalled();
    expect(await scoped('superadmin')).toMatchObject([{ ...user, additionalMemberships: extra }]);
    expect(service.additionalMemberships).toHaveBeenCalledWith(['m'], 'north');
  });

  it('excludes the selected organisation and exposes only organisation names, ids and roles', async () => {
    const find = jest.fn().mockResolvedValue(['north', 'west'].map(orgId => ({
      userId: 'm', orgId, role: 'editor', organization: { name: orgId, privateField: 'private' },
    })));
    const users = new UsersService({} as Repository<User>, { find } as unknown as Repository<OrganizationMembership>);
    const extra = await users.additionalMemberships(['m'], 'north');
    expect(find).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: expect.objectContaining({ value: ['m'] }), status: 'active' },
    }));
    expect(extra.get('m')).toEqual([{ orgId: 'west', orgName: 'west', role: 'editor' }]);
  });

  it('distinguishes pending invitations from activated accounts without exposing credentials', async () => {
    service.findByMembershipOrg.mockResolvedValueOnce([
      { id: 'pending', name: 'Pending', email: 'pending@example.org', role: 'user', passwordHash: null, inviteTokenVersion: 3 },
      { id: 'active', name: 'Active', email: 'active@example.org', role: 'user', passwordHash: 'secret-hash' },
    ]);
    const result = await controller.list({ user: { role: 'org_admin' }, effectiveOrgId: 'org-1' });
    expect(result.map((u) => u.accountStatus)).toEqual(['invited', 'active']);
    for (const user of result) {
      expect(user).not.toHaveProperty('passwordHash');
      expect(user).not.toHaveProperty('inviteTokenVersion');
    }
  });

  it('rejects the global directory outside the superadmin area', async () => {
    await expect(
      controller.directory({
        user: { role: 'superadmin' },
        effectiveOrgId: 'org-1',
      }),
    ).rejects.toThrow('Globale Benutzerliste');

    await expect(
      controller.directory({
        user: { role: 'org_admin' },
        effectiveOrgId: null,
      }),
    ).rejects.toThrow('Globale Benutzerliste');
  });

  it('does not use legacy organization or role for an account with no active memberships', async () => {
    service.findAllActiveMembershipUsers.mockResolvedValueOnce([]);
    const result = await controller.directory({ user: { role: 'superadmin' }, effectiveOrgId: null });
    expect(result[0]).toMatchObject({ id: 'user-1', orgId: null, org: null, role: 'user' });
  });

  it('allows explicit account deletion only in global superadmin scope', async () => {
    await expect(controller.removeAccount('user-1', {
      user: { id: 'root', role: 'superadmin' }, effectiveOrgId: null,
    })).resolves.toEqual({ ok: true });
    expect(service.removeAccount).toHaveBeenCalledWith('user-1');
  });

  it.each([
    { user: { id: 'admin', role: 'org_admin' }, effectiveOrgId: 'org-1' },
    { user: { id: 'admin', role: 'org_admin' }, effectiveOrgId: null },
    { user: { id: 'root', role: 'superadmin' }, effectiveOrgId: 'org-1' },
    { user: { id: 'user-1', role: 'superadmin' }, effectiveOrgId: null },
  ])('rejects account deletion outside the permitted context or for self', async (req) => {
    await expect(controller.removeAccount('user-1', req)).rejects.toThrow();
    expect(service.removeAccount).not.toHaveBeenCalled();
  });

  it('delegates an authorized role change to the membership writer', async () => {
    await controller.update('admin-1', { role: 'editor' }, { user: { role: 'org_admin' }, effectiveOrgId: 'org-1' });
    expect(service.addMembership).toHaveBeenCalledWith('admin-1', 'org-1', 'editor');
  });
});
