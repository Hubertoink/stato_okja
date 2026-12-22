import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { OrgScopeGuard } from './org-scope.guard';
import { ActivitiesController } from '../activities/activities.controller';
import { OrgsController } from '../orgs/orgs.controller';
import { OrgsService } from '../orgs/orgs.service';

function createExecutionContext(request: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => ({}),
      getNext: () => undefined,
    }),
  } as ExecutionContext;
}

describe('OrgScopeGuard', () => {
  it.each([undefined, 'null', 'house-a'])('limits platform users to administrative handlers (%s)', async header => {
    const guard = new OrgScopeGuard({} as OrgsService);
    const request = {
      headers: { 'x-org-scope': header },
      user: { id: 'admin', role: 'superadmin' },
      effectiveOrgId: 'stale',
    };
    const ctx = createExecutionContext(request);
    for (const handler of [
      ActivitiesController.prototype.findAll, ActivitiesController.prototype.create,
      OrgsController.prototype.exportMasterData, OrgsController.prototype.updateOpeningHours,
      OrgsController.prototype.taxonomySettings,
    ]) {
      ctx.getHandler = () => handler;
      await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(ForbiddenException);
    }
    ctx.getHandler = () => OrgsController.prototype.create;
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(request.effectiveOrgId).toBeNull();
  });

  it('rejects a stored scope that is not an active membership', async () => {
    const orgs = {
      listActiveMemberships: jest.fn().mockResolvedValue([
        { orgId: 'new-org', role: 'editor' },
      ]),
    } as unknown as OrgsService;
    const guard = new OrgScopeGuard(orgs);
    const request: {
      headers: { 'x-org-scope': string };
      user: { id: string; role: string; orgId: string };
      effectiveOrgId?: string | null;
    } = {
      headers: { 'x-org-scope': 'old-org' },
      user: { id: 'user-1', role: 'user', orgId: 'new-org' },
    };

    await expect(guard.canActivate(createExecutionContext(request))).rejects.toBeInstanceOf(ForbiddenException);
  });

  it.each([undefined, '', 'null'])('requires an explicit scope for a member (%s)', async (header) => {
    const orgs = { listActiveMemberships: jest.fn() };
    const guard = new OrgScopeGuard(orgs as unknown as OrgsService);
    await expect(guard.canActivate(createExecutionContext({
      headers: header === undefined ? {} : { 'x-org-scope': header },
      user: { id: 'member', orgId: 'home', role: 'editor' },
    }))).rejects.toBeInstanceOf(ForbiddenException);
    expect(orgs.listActiveMemberships).not.toHaveBeenCalled();
  });

  it('still rejects null scope for users that must stay inside their org', async () => {
    const orgs = {
      listActiveMemberships: jest.fn().mockResolvedValue([{ orgId: 'own-org', role: 'org_admin' }]),
    } as unknown as OrgsService;
    const guard = new OrgScopeGuard(orgs);
    const request: {
      headers: { 'x-org-scope': string };
      user: { id: string; role: string; orgId: string };
      effectiveOrgId?: string | null;
    } = {
      headers: { 'x-org-scope': 'null' },
      user: { id: 'user-1', role: 'org_admin', orgId: 'own-org' },
    };

    await expect(guard.canActivate(createExecutionContext(request))).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('switches role and scope only to an explicitly assigned organization', async () => {
    const orgs = {
      listActiveMemberships: jest.fn().mockResolvedValue([
        { orgId: 'house-a', role: 'editor' },
        { orgId: 'house-b', role: 'org_admin' },
      ]),
    } as unknown as OrgsService;
    const guard = new OrgScopeGuard(orgs);
    const request: {
      headers: { 'x-org-scope': string };
      user: { id: string; role: string; orgId: string };
      effectiveOrgId?: string | null;
    } = {
      headers: { 'x-org-scope': 'house-b' },
      user: { id: 'user-1', role: 'editor', orgId: 'house-a' },
    };

    await expect(guard.canActivate(createExecutionContext(request))).resolves.toBe(true);
    expect(request.effectiveOrgId).toBe('house-b');
    expect(request.user).toMatchObject({ orgId: 'house-b', role: 'org_admin' });
  });
});
