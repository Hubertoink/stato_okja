import { AuthController } from './auth.controller';

describe('AuthController local user creation', () => {
  it('uses the chosen organisation for a superadmin in the global area', async () => {
    const auth = { createLocalUser: jest.fn().mockResolvedValue({ id: 'user-1' }) };
    const controller = new AuthController(auth as never, {} as never, {} as never);

    await controller.createLocalUser(
      {
        email: 'new@example.org',
        name: 'New User',
        role: 'user',
        orgId: 'org-2',
        temporaryPassword: 'StrongPassword1!',
      },
      { user: { id: 'admin-1', role: 'superadmin', orgId: null }, effectiveOrgId: null },
    );

    expect(auth.createLocalUser).toHaveBeenCalledWith(expect.objectContaining({
      orgId: 'org-2',
      role: 'user',
    }));
  });

  it('keeps the active organisation authoritative for an organisation admin', async () => {
    const auth = { createLocalUser: jest.fn().mockResolvedValue({ id: 'user-1' }) };
    const controller = new AuthController(auth as never, {} as never, {} as never);

    await controller.createLocalUser(
      {
        email: 'new@example.org',
        name: 'New User',
        role: 'user',
        orgId: 'foreign-org',
        temporaryPassword: 'StrongPassword1!',
      },
      { user: { id: 'admin-1', role: 'org_admin', orgId: 'org-1' }, effectiveOrgId: 'org-1' },
    );

    expect(auth.createLocalUser).toHaveBeenCalledWith(expect.objectContaining({ orgId: 'org-1' }));
  });
});

describe('refresh cookie rotation', () => {
  it('rotates a previous cookie and reads the sealed cookie on logout', async () => {
    const previous = 'a'.repeat(48) + '.' + 'b'.repeat(64);
    const auth = {
      refreshSession: jest.fn().mockResolvedValue({ refreshToken: 'rotated', refreshTokenMaxAgeMs: 3000, access_token: 'access' }),
      revokeRefreshSession: jest.fn(),
    };
    const controller = new AuthController(auth as never, {} as never, {} as never);
    const res = { cookie: jest.fn(), clearCookie: jest.fn() };
    const session = await controller.refresh({ headers: { cookie: 'stato_refresh_token=' + previous } }, 'csrf', res as never);
    expect(auth.refreshSession).toHaveBeenCalledWith(previous, 'csrf', expect.any(Object));
    expect(session).toEqual({ access_token: 'access' });
    expect(res.cookie).toHaveBeenCalledWith('stato_refresh_token', expect.stringMatching(/^v1\./), expect.objectContaining({ httpOnly: true, maxAge: 3000 }));
    const cookie = 'stato_refresh_token=' + res.cookie.mock.calls[0][1];
    await controller.logout({ headers: { cookie } }, 'csrf', res as never);
    expect(auth.revokeRefreshSession).toHaveBeenCalledWith('rotated');
  });
});
