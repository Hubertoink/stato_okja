import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import OrgUserManagement, { UserRow } from './OrgUserManagement';
import { fetchUsers, groupDirectoryUsers, resendUserInvitation, updateUserApi } from '@/lib/users';
import { DEFAULT_PUBLIC_CONFIG } from '@/lib/publicConfig';
import type { UserDto } from '@/lib/users';

vi.mock('@/lib/auth', () => ({ useAuth: () => ({ user: { id: 'admin', role: 'org_admin', orgId: 'org-1' } }) }));
vi.mock('@/lib/orgScope', () => ({ useOrgScope: () => ({ scope: 'org-1' }) }));
vi.mock('@/components/Toast', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('@/lib/orgs', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/orgs')>(),
  listAccessibleOrgs: async () => [{ id: 'org-1', name: 'Hochi' }],
}));
vi.mock('@/lib/publicConfig', async importOriginal => {
  const config = await importOriginal<typeof import('@/lib/publicConfig')>();
  return { ...config, fetchPublicConfig: async () => config.DEFAULT_PUBLIC_CONFIG };
});
vi.mock('@/lib/users', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/lib/users')>(),
  fetchUsers: vi.fn(),
  resendUserInvitation: vi.fn(),
  updateUserApi: vi.fn(),
}));

it('combines status pills with header search and clears the query independently', async () => {
  vi.mocked(fetchUsers).mockResolvedValueOnce([
    { id: '1', name: 'Mara', email: 'mara@example.org', role: 'editor', accountStatus: 'invited' },
    { id: '2', name: 'Tom', email: 'tom@example.org', role: 'user', accountStatus: 'active' },
  ]);
  render(<OrgUserManagement />);
  expect(await screen.findByRole('button', { name: 'Alle (2)', pressed: true })).toBeVisible();
  expect(screen.getByText('Hochi')).toBeVisible();
  expect(screen.queryByRole('searchbox')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Eingeladen (1)' }));
  expect(screen.queryByText('Tom')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Suche öffnen' }));
  const input = screen.getByRole('searchbox', { name: 'Name, E-Mail, Organisation' });
  fireEvent.change(input, { target: { value: 'tom@' } });
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(screen.queryByRole('searchbox')).toBeNull();
  expect(screen.getByText('Suche: tom@')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Eingeladen (0)', pressed: true })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Filter entfernen' }));
  expect(screen.getByRole('button', { name: 'Eingeladen (1)', pressed: true })).toBeVisible();
  expect(screen.getByText('Mara')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Aktiv (1)' }));
  expect(screen.getByText('Tom')).toBeVisible();
  expect(screen.queryByText('Mara')).toBeNull();
});

describe('pending invitations in the user list', () => {
  const onReload = vi.fn();
  const showToast = vi.fn();
  const pending: UserDto = { id: 'pending', name: 'Mara', email: 'mara@example.org', role: 'editor', orgId: 'org-1', accountStatus: 'invited' };
  const view = (isMobile = false, userData = pending) => render(<UserRow
    userData={userData} currentUser={{ id: 'admin', role: 'org_admin' }} isMobile={isMobile}
    onReload={onReload} onAssign={vi.fn()} onDelete={vi.fn()} resetConfig={DEFAULT_PUBLIC_CONFIG} showToast={showToast}
  />);
  beforeEach(() => vi.clearAllMocks());
  function openMenu() {
    fireEvent.click(screen.getByRole('button', { name: 'Aktionen für Mara' }));
  }
  function sendAgain() {
    openMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Erneut einladen' }));
    expect(resendUserInvitation).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Persönliche Nachricht (optional)'), { target: { value: ' Hallo Mara! ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Einladung senden' }));
  }

  it.each([false, true])('shows pending status and resends on desktop/mobile (%s)', async (isMobile) => {
    let finish!: () => void;
    vi.mocked(resendUserInvitation).mockReturnValueOnce(new Promise<void>((resolve) => { finish = resolve; }));
    view(isMobile);
    expect(screen.getByText('Einladung offen')).toBeInTheDocument();
    sendAgain();
    expect(screen.getByRole('button', { name: 'Wird gesendet …' })).toBeDisabled();
    expect(resendUserInvitation).toHaveBeenCalledExactlyOnceWith('pending', 'Hallo Mara!');
    finish();
    await waitFor(() => expect(onReload).toHaveBeenCalledOnce());
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining('erneut gesendet'), { type: 'success' });
  });

  it('does not show an invitation action for an activated account', () => {
    view(false, { ...pending, accountStatus: 'active' });
    openMenu();
    expect(screen.queryByText('Einladung offen')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Erneut einladen' })).not.toBeInTheDocument();
  });

  it.each([
    { isMobile: false, globalDirectory: false }, { isMobile: false, globalDirectory: true },
    { isMobile: true, globalDirectory: false }, { isMobile: true, globalDirectory: true },
  ])('displays a global superadmin with a user membership and protects its row ($isMobile, $globalDirectory)', ({ isMobile, globalDirectory }) => {
    render(<UserRow
      userData={{ ...pending, role: 'user', isGlobalSuperadmin: true, accountStatus: 'active' }}
      currentUser={{ id: 'viewer', role: globalDirectory ? 'superadmin' : 'org_admin' }}
      isMobile={isMobile} deleteAccount={globalDirectory}
      onReload={onReload} onAssign={vi.fn()} onDelete={vi.fn()} resetConfig={DEFAULT_PUBLIC_CONFIG} showToast={showToast}
    />);
    if (globalDirectory) openMenu();
    expect(screen.getByText('Superadmin')).toBeInTheDocument();
    expect(screen.queryByText('Benutzer')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^(Rolle|Rolle ändern|Benutzerkonto löschen|Organisationszugang entziehen)$/ })).not.toBeInTheDocument();
  });

  it('groups global access rows, searches additional organisations and saves to the selected one', async () => {
    const [person, standalone] = groupDirectoryUsers([
      { ...pending, org: { id: 'org-1', name: 'Nord' } },
      { ...pending, orgId: 'west', org: { id: 'west', name: 'West' }, role: 'org_admin' },
      { ...pending, id: 'b', orgId: null },
    ]);
    expect(standalone.additionalMemberships).toEqual([]);
    render(<UserRow userData={person} currentUser={{ id: 'viewer', role: 'superadmin' }}
      isMobile={false} deleteAccount query="west" onReload={onReload} onAssign={vi.fn()} onDelete={vi.fn()}
      resetConfig={DEFAULT_PUBLIC_CONFIG} showToast={showToast} />);
    expect(screen.getByText('West')).toBeVisible();
    expect(screen.getByText('Admin')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Weitere Organisationen von Mara' }));
    expect(screen.queryByText('West')).not.toBeInTheDocument();
    openMenu();
    expect(screen.getByRole('button', { name: 'Benutzerkonto löschen' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Rolle ändern' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Organisation' }), { target: { value: 'west' } });
    const role = screen.getByRole('combobox', { name: 'Neue Rolle' });
    expect(role).toHaveValue('org_admin');
    fireEvent.change(role, { target: { value: 'user' } });
    fireEvent.click(screen.getByRole('button', { name: 'Rolle ändern' }));
    await waitFor(() => expect(updateUserApi).toHaveBeenCalledExactlyOnceWith('pending', { orgId: 'west', role: 'user' }));
  });

  it('keeps extra organisations and account actions out of the admin view', () => {
    view(false, { ...pending, additionalMemberships: [{ orgId: 'b', orgName: 'West', role: 'editor' }] });
    expect(screen.queryByText('West')).toBeNull();
    expect(screen.queryByText('+1')).toBeNull();
    openMenu();
    expect(screen.getByRole('button', { name: 'Zugang entziehen' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Organisationen verwalten|Passwort zurücksetzen|Benutzerkonto löschen/ })).toBeNull();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps resend available and reports delivery errors', async () => {
    vi.mocked(resendUserInvitation).mockRejectedValueOnce({ response: { status: 503, data: { message: 'Versand fehlgeschlagen' } } });
    view();
    sendAgain();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Einladung senden' })).toBeEnabled());
    expect(showToast).toHaveBeenCalledWith('Versand fehlgeschlagen', { type: 'error' });
    expect(onReload).not.toHaveBeenCalled();
  });

  it('refreshes stale pending status when the invitation has already been accepted', async () => {
    vi.mocked(resendUserInvitation).mockRejectedValueOnce({ response: { status: 409 } });
    view();
    sendAgain();
    await waitFor(() => expect(onReload).toHaveBeenCalledOnce());
    expect(showToast).toHaveBeenCalledWith(expect.any(String), { type: 'error' });
  });
});
