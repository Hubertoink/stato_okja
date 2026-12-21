import { InvitationMessageField } from '@/components/InvitationMessageField';
import { invitationFeedback } from '@/lib/invitationFeedback';
import RemoveUserModal from '@/components/RemoveUserModal';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useAuth, type Role } from '@/lib/auth';
import {
  fetchGlobalUsers,
  fetchUsers,
  removeUserMembershipApi,
  resendUserInvitation,
  updateUserApi,
  type UserDto,
} from '@/lib/users';
import { createLocalUserApi, inviteUserApi, listAccessibleOrgs, listOrgs, type OrgDto } from '@/lib/orgs';
import { useOrgScope } from '@/lib/orgScope';
import {
  Trash2,
  UserRoundMinus,
  ChevronDown,
  KeyRound,
  Users,
  Shield,
  Pencil,
  User as UserIcon,
  Building2,
  Mail,
  Search,
  HelpCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { adminResetPassword } from '@/lib/password';
import {
  DEFAULT_PUBLIC_CONFIG,
  fetchPublicConfig,
  type AdminResetActionMode,
  type PublicConfig,
} from '@/lib/publicConfig';
import { useToast } from '@/components/Toast';
import Modal from '@/components/Modal';
import AssignOrgModal from '@/components/AssignOrgModal';
import { useIsMobile } from '@/lib/useIsMobile';
import PasswordRequirementsHint from '@/components/PasswordRequirementsHint';
import { buildTemporaryPassword, getPasswordValidationMessage } from '@/lib/passwordPolicy';
import { getEmailValidationMessage } from '@/lib/emailValidation';
import { autoT } from '@/i18n/auto';
import { useTranslation } from 'react-i18next';
import './OrgUserManagement.css';
import { UserActions } from '@/components/UserActions';
import { MenuItem } from '@/components/ui/Menu';
import { Button, CreateButton } from '@/components/ui/Button';
import { FieldError, FieldLabel, Input, Select } from '@/components/ui/Field';

type DirectoryFilter = 'all' | 'active' | 'invited';

export default function OrgUserManagement() {
  const { user } = useAuth();
  const { scope } = useOrgScope();
  // Never reuse another scope's expanded accounts, pending requests or dialogs.
  return <UserDirectory key={`${user?.id}:${user?.role}:${scope}`} />;
}

function UserDirectory() {
  const { user } = useAuth();
  const { t } = useTranslation('common');
  const { showToast } = useToast();
  const { scope } = useOrgScope();
  const isMobile = useIsMobile(768);
  const isScopedOrgView = typeof scope === 'string';
  const isGlobalSuperadminView = user?.role === 'superadmin' && scope === null;

  // Create user modal state
  const [personalMessage, setPersonalMessage] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Exclude<Role, 'superadmin'>>('user');
  const [targetOrgId, setTargetOrgId] = useState<string | ''>('');
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [creating, setCreating] = useState(false);

  // User list state
  const [users, setUsers] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<DirectoryFilter>('all');
  const reloadRequestRef = useRef(0);

  // Modals
  const [confirmUser, setConfirmUser] = useState<UserDto | null>(null);
  const [assignUser, setAssignUser] = useState<UserDto | null>(null);

  // Orgs for dropdown
  const [orgs, setOrgs] = useState<OrgDto[]>([]);
  const [publicConfig, setPublicConfig] = useState<PublicConfig>(DEFAULT_PUBLIC_CONFIG);

  async function reload() {
    const requestId = ++reloadRequestRef.current;
    setLoading(true);
    setError(null);
    try {
      const list = isGlobalSuperadminView ? await fetchGlobalUsers() : await fetchUsers();
      if (reloadRequestRef.current !== requestId) return;
      setUsers(list);
    } catch (e: unknown) {
      if (reloadRequestRef.current !== requestId) return;
      const msg =
        (e as { response?: { data?: { message?: unknown } } })?.response?.data?.message ||
        autoT('ui_211e58a9e2c6');
      setError(
        Array.isArray(msg as unknown as unknown[]) ? (msg as unknown[]).join(', ') : String(msg),
      );
    } finally {
      if (reloadRequestRef.current === requestId) setLoading(false);
    }
  }

  useEffect(() => {
    setUsers([]);
    setError(null);
    void reload();
  }, [scope, user?.id, user?.role]);

  useEffect(() => {
    (async () => {
      try {
        if (user?.role === 'superadmin') {
          setOrgs(await listOrgs());
        } else {
          setOrgs(await listAccessibleOrgs());
        }
      } catch {
        /* ignore */
      }
    })();
  }, [user?.id, user?.role, user?.memberships]);

  // Organisation admins always create or add users in the active scope. Keep
  // the form state in sync when they switch between two admin memberships.
  useEffect(() => {
    if (user?.role !== 'superadmin') setTargetOrgId(user?.orgId ?? '');
  }, [user?.role, user?.orgId]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const config = await fetchPublicConfig();
        if (!cancelled) setPublicConfig(config);
      } catch {
        /* keep defaults */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Get current org name for display
  const activeOrgName = (() => {
    if (typeof scope === 'undefined') return 'Superadmin Bereich';
    if (scope === null) return 'Superadmin Bereich';
    const found = orgs.find((o) => o.id === scope);
    if (found?.name) return found.name;
    if (user?.orgId === scope && (user as { orgName?: string }).orgName)
      return (user as { orgName?: string }).orgName as string;
    return `Org ${scope.substring(0, 6)}…`;
  })();

  const query = searchQuery.trim().toLowerCase();
  const matches = users.filter(person =>
    !query || [person.name, person.email, person.org?.name].some(value => value?.toLowerCase().includes(query))
    || (user?.role === 'superadmin' && person.additionalMemberships?.some(item => item.orgName.toLowerCase().includes(query))),
  );
  const groups = {
    all: matches,
    active: matches.filter(person => person.accountStatus !== 'invited'),
    invited: matches.filter(person => person.accountStatus === 'invited'),
  };
  const filteredUsers = groups[filter];
  const emailValidationMessage = getEmailValidationMessage(email);

  // Reset create form
  const resetCreateForm = () => {
    setPersonalMessage('');
    setEmail('');
    setName('');
    setRole('user');
    setTargetOrgId(user?.role !== 'superadmin' ? (user?.orgId ?? '') : '');
    setTemporaryPassword('');
  };

  // Handle create user
  const handleCreate = async () => {
    if (!email.trim() || !targetOrgId) return;
    if (emailValidationMessage) return;
    const localProvisioning = publicConfig.userProvisioningMode === 'local';
    if (
      localProvisioning &&
      (!temporaryPassword || getPasswordValidationMessage(temporaryPassword))
    )
      return;

    setCreating(true);
    try {
      const selectedOrgId =
        user?.role === 'superadmin'
          ? targetOrgId || null
          : (targetOrgId as string) || (user?.orgId ?? null);
      let invitationMessage = '';
      if (localProvisioning) {
        await createLocalUserApi({
          email: email.trim(),
          name: name.trim() || email.split('@')[0],
          role,
          orgId: selectedOrgId as string,
          temporaryPassword,
        });
      } else {
        const invitation = await inviteUserApi({
          email: email.trim(),
          name: name.trim() || email.split('@')[0],
          role,
          orgId: selectedOrgId,
          message: personalMessage,
        });
        invitationMessage = invitationFeedback(invitation);
      }

      resetCreateForm();
      setFilter('all');
      setSearchQuery('');
      setCreateModalOpen(false);
      await reload();
      showToast(localProvisioning ? autoT('ui_3e9d9ed6bfed') : invitationMessage, {
        type: 'success',
      });
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { message?: unknown } } })?.response?.data?.message ||
        autoT('ui_afe7111f97a8');
      showToast(
        Array.isArray(msg as unknown as unknown[]) ? (msg as unknown[]).join(', ') : String(msg),
        { type: 'error', durationMs: 3500 },
      );
    } finally {
      setCreating(false);
    }
  };

  if (!user) return null;

  // An organisation admin manages users only in the active organisation. A
  // different organisation requires an explicit scope switch first.
  const availableOrgs = user?.role === 'superadmin'
    ? orgs
    : orgs.filter((org) => org.id === (user?.orgId ?? scope));

  return (
    <div className="user-directory mx-auto px-3 sm:px-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-6 sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-viridian flex items-center gap-2">
            <Users className="w-6 h-6" />
            {autoT('ui_1ea1e1f1bc9e')}
          </h2>
          <p className="text-sm text-gray-600 mt-1 flex items-center gap-1.5">
            <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {isGlobalSuperadminView
              ? t('userManagement.globalUsers')
              : isScopedOrgView
                ? activeOrgName
                : t('userManagement.unassignedUsers')}
          </p>
        </div>
        <CreateButton
          className="shrink-0"
          onClick={() => {
            resetCreateForm();
            setCreateModalOpen(true);
          }}
          aria-label={
            publicConfig.userProvisioningMode === 'local'
              ? autoT('ui_464d554f6c6d')
              : autoT('ui_744a87e36886')
          }
        >
          <span className="sm:hidden">
            {t(publicConfig.userProvisioningMode === 'local' ? 'userManagement.create' : 'userManagement.invite')}
          </span>
          <span className="hidden sm:inline">
            {publicConfig.userProvisioningMode === 'local'
              ? autoT('ui_1614f4af1460')
              : autoT('ui_744a87e36886')}
          </span>
        </CreateButton>
      </div>

      <section className="modern-card user-panel" aria-label={autoT('ui_f73f37bacbdd')}>
        <div className="user-toolbar">
          <div className="user-tabs" role="group" aria-label={t('userManagement.filter')}>
            {(['all', 'active', 'invited'] as const).map(key => (
              <Button key={key} variant="ghost" size="sm" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                {t(`userManagement.${key}`)} <span>{groups[key].length}</span>
              </Button>
            ))}
          </div>
          <div className="user-search">
            <Search aria-hidden="true" />
            <Input
              type="search"
              placeholder={t('userManagement.search')}
              aria-label={t('userManagement.search')}
              value={searchQuery}
              onChange={event => setSearchQuery(event.target.value)}
            />
          </div>
        </div>
        {loading ? (
          <p role="status" className="p-8 text-center text-gray-500">{autoT('ui_fdfb01fa6df9')}</p>
        ) : error ? (
          <p role="alert" className="p-4 text-[var(--status-danger-text)]">{error}</p>
        ) : !filteredUsers.length ? (
          <div className="text-center py-12">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            {query || filter !== 'all' ? (
              <>
                <p className="text-gray-500 mb-4">{autoT('ui_dddda7684ac4')}</p>
                <Button variant="secondary" onClick={() => { setSearchQuery(''); setFilter('all'); }}>
                  {t('userManagement.reset')}
                </Button>
              </>
            ) : <p>{autoT('ui_15ef9a8b600f', { value0: isScopedOrgView ? ` in ${activeOrgName}` : '' })}</p>}
          </div>
        ) : (
          <>
            <div className="user-columns" aria-hidden="true">
              <span>{autoT('ui_bd26f3d230af')}</span>
              <div className="user-access"><span>{t('workflow.organization')}</span><span>{autoT('ui_6237f0afe77f')}</span></div>
              <span>{t('userManagement.status')}</span>
            </div>
            <ul>
              {filteredUsers.map(person => (
                <UserRow
                  key={person.id}
                  userData={person}
                  currentUser={user}
                  query={query}
                  deleteAccount={isGlobalSuperadminView}
                  isMobile={isMobile}
                  onReload={reload}
                  onAssign={() => setAssignUser(person)}
                  onDelete={() => setConfirmUser(person)}
                  resetConfig={publicConfig}
                  showToast={showToast}
                />
              ))}
            </ul>
          </>
        )}
      </section>

      {/* Create User Modal */}
      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title={
          publicConfig.userProvisioningMode === 'local'
            ? autoT('ui_d18b3ef3514d')
            : autoT('ui_be454fe3dbfd')
        }
        maxWidth="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            <div>
              <FieldLabel className="mb-1">{autoT('ui_709a23220f2c')}</FieldLabel>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full"
                placeholder={autoT('ui_57d950a48336')}
              />
              <p className="mt-1 text-xs text-[var(--text-muted)]">{autoT('ui_14c8987e027b')}</p>
            </div>
            <div>
              <FieldLabel className="mb-1">{autoT('ui_9811c39359c5')}</FieldLabel>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full"
                placeholder={autoT('ui_15c8c90e4b60')}
                autoFocus
                invalid={Boolean(emailValidationMessage)}
              />
              {emailValidationMessage && <FieldError>{emailValidationMessage}</FieldError>}
            </div>
          </div>

          {publicConfig.userProvisioningMode !== 'local' && (
            <InvitationMessageField value={personalMessage} onChange={setPersonalMessage} />
          )}
          {publicConfig.userProvisioningMode === 'local' && (
            <div className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3">
              <FieldLabel className="mb-1 text-[var(--status-warning-text)]">
                {autoT('ui_c07dc032f12a')}
              </FieldLabel>
              <Input
                type="password"
                value={temporaryPassword}
                onChange={(event) => setTemporaryPassword(event.target.value)}
                className="w-full"
                autoComplete="new-password"
              />
              <PasswordRequirementsHint password={temporaryPassword} className="mt-2" />
              <p className="mt-2 text-xs text-[var(--status-warning-text)]">
                {autoT('ui_3402fb901043')}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel className="mb-1">{autoT('ui_695feaaed412')}</FieldLabel>
              <Select
                className="w-full"
                value={targetOrgId}
                onChange={(e) => setTargetOrgId(e.target.value)}
                disabled={user?.role !== 'superadmin'}
              >
                <option value="">{autoT('ui_4b0896060a4d')}</option>
                {availableOrgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <FieldLabel className="mb-1">{autoT('ui_6237f0afe77f')}</FieldLabel>
              <Select
                value={role}
                onChange={(e) => setRole(e.target.value as Exclude<Role, 'superadmin'>)}
                className="w-full"
              >
                <option value="user">{autoT('ui_bd26f3d230af')}</option>
                <option value="editor">Editor</option>
                <option value="org_admin">{autoT('ui_1eda23758be9')}</option>
              </Select>
            </div>
          </div>

          {/* Role explanation */}
          <div className="rounded-lg bg-[var(--surface-2)] p-3 text-sm text-[var(--text-secondary)]">
            <div className="flex items-start gap-2 mb-2">
              <UserIcon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              <div>
                <strong>{autoT('ui_e8321efba4c2')}</strong> {autoT('ui_c9319abe9cdf')}
              </div>
            </div>
            <div className="flex items-start gap-2 mb-2">
              <Pencil className="mt-0.5 h-4 w-4 shrink-0 text-viridian" />
              <div>
                <strong>Editor:</strong> {autoT('role_editor_description')}
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Shield className="w-4 h-4 mt-0.5 shrink-0 text-viridian" />
              <div>
                <strong>{autoT('ui_9e2aeb7aa5cc')}</strong> {autoT('ui_32a6e772e5c4')}
              </div>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 border-t border-[var(--border-subtle)] pt-2">
            <Button variant="secondary" onClick={() => setCreateModalOpen(false)}>
              {autoT('ui_07af7cb30fca')}
            </Button>
            <Button
              disabled={
                !email.trim() ||
                Boolean(emailValidationMessage) ||
                !targetOrgId ||
                creating ||
                (publicConfig.userProvisioningMode === 'local' &&
                  (!temporaryPassword || Boolean(getPasswordValidationMessage(temporaryPassword))))
              }
              onClick={handleCreate}
            >
              {creating && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              )}
              {publicConfig.userProvisioningMode === 'local' ? (
                <KeyRound className="w-4 h-4" />
              ) : (
                <Mail className="w-4 h-4" />
              )}
              {publicConfig.userProvisioningMode === 'local'
                ? autoT('ui_464d554f6c6d')
                : autoT('ui_39e31ae7a854')}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete confirmation modal */}
      <RemoveUserModal
        key={`${confirmUser?.id}:${isGlobalSuperadminView}`}
        user={confirmUser}
        deleteAccount={isGlobalSuperadminView}
        onClose={() => setConfirmUser(null)}
        onRemoved={() => {
          setConfirmUser(null);
          reload();
        }}
      />

      {/* Assign org modal */}
      {assignUser && <AssignOrgModal
        open
        currentOrgId={isScopedOrgView ? scope : undefined}
        protectRoles={assignUser.isGlobalSuperadmin ?? assignUser.role === 'superadmin'}
        onClose={() => setAssignUser(null)}
        userName={assignUser.name || assignUser.email}
        userId={assignUser.id}
        onAssign={async changes => {
          let saved = 0;
          try {
            for (const change of changes) {
              await updateUserApi(assignUser.id, change);
              saved++;
            }
            showToast('Organisationszugänge gespeichert.', { type: 'success' });
          } catch (err: unknown) {
            const message = (err as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
            const detail = Array.isArray(message) ? message.join(', ') : String(message || 'Zuweisung fehlgeschlagen');
            showToast(saved ? `${saved} von ${changes.length} Änderungen gespeichert. ${detail}` : detail, { type: 'error' });
          } finally {
            setAssignUser(null);
            await reload();
          }
        }}
        onRemoveMembership={async (orgId) => {
          await removeUserMembershipApi(assignUser.id, orgId);
          await reload();
          showToast('Organisationszugang wurde entfernt.', { type: 'success' });
        }}
      />}
    </div>
  );
}

// Individual user row component
export function UserRow({
  userData,
  currentUser,
  deleteAccount = false,
  query = '',
  isMobile,
  onReload,
  onAssign,
  onDelete,
  resetConfig,
  showToast,
}: {
  userData: UserDto;
  currentUser: { id: string; role: string };
  deleteAccount?: boolean;
  query?: string;
  isMobile: boolean;
  onReload: () => void;
  onAssign: () => void;
  onDelete: () => void;
  resetConfig: PublicConfig;
  showToast: (msg: string, opts?: { type?: 'success' | 'error' | 'info' }) => void;
}) {
  const { t } = useTranslation('common');
  const isCurrentUser = userData.id === currentUser.id;
  const isSuperadmin = userData.isGlobalSuperadmin ?? userData.role === 'superadmin';
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleHelpOpen, setRoleHelpOpen] = useState(false);
  const [resendOpen, setResendOpen] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resending, setResending] = useState(false);
  const resendLock = useRef(false);
  const isInvited = userData.accountStatus === 'invited';
  const isRoot = currentUser.role === 'superadmin';
  const canEdit = !isSuperadmin && !isCurrentUser;
  const canResend = isInvited && !isCurrentUser && (isRoot || currentUser.role === 'org_admin');
  const [resetOpen, setResetOpen] = useState(false);
  const name = userData.name || userData.email;
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const color = Array.from(userData.id).reduce((sum, char) => sum + char.charCodeAt(0), 0) % 6;
  const orgName = userData.org?.name || t(userData.orgId ? 'userManagement.unknownOrganization' : 'userManagement.unassignedGroup');
  const other = isRoot ? userData.additionalMemberships ?? [] : [];
  const accesses = [{ orgId: userData.orgId, orgName, role: userData.role }, ...other];
  const [expansion, setExpansion] = useState<{ query: string; open: boolean }>();
  const expanded = other.length > 0 && (expansion?.query === query ? expansion.open :
    !!query && !orgName.toLowerCase().includes(query) && other.some(item => item.orgName.toLowerCase().includes(query)));
  const [roleOrgId, setRoleOrgId] = useState(userData.orgId);
  const roleAccess = accesses.find(entry => entry.orgId === roleOrgId);
  const [pendingRole, setPendingRole] = useState<Role>(userData.role);
  const [savingRole, setSavingRole] = useState(false);
  const handleResend = async () => {
    if (resendLock.current) return;
    resendLock.current = true;
    setResending(true);
    try {
      await resendUserInvitation(userData.id, resendMessage.trim() || undefined);
      setResendOpen(false);
      showToast(autoT('invitation_resent'), { type: 'success' });
      onReload();
    } catch (error: unknown) {
      const response = (error as { response?: { status?: number; data?: { message?: string | string[] } } }).response;
      const message = response?.data?.message;
      showToast(Array.isArray(message) ? message.join(', ') : message || autoT('invitation_resend_error'), { type: 'error' });
      if (response?.status === 409) onReload();
    } finally {
      resendLock.current = false;
      setResending(false);
    }
  };
  return (
    <li className="user-row">
      <div className="user-identity">
        <span className="user-initials" data-color={color} aria-hidden="true">{initials}</span>
        <div className="min-w-0">
          <p className="truncate font-semibold" title={name}>{name}</p>
          <p className="truncate text-[var(--text-muted)]" title={userData.email}>{userData.email}</p>
        </div>
      </div>
      <div className="user-memberships">
        {accesses.slice(0, expanded ? accesses.length : 1).map((entry, index) => {
          const role = isSuperadmin ? 'superadmin' : entry.role;
          const Icon = role === 'editor' ? Pencil : role === 'user' ? UserIcon : Shield;
          return (
            <div key={entry.orgId ?? 'unassigned'} className="user-access">
              <div className="user-org">
                <span className={query && entry.orgName.toLowerCase().includes(query) ? 'font-semibold text-viridian' : ''}>
                  {entry.orgName}
                </span>
                {index === 0 && other.length > 0 && (
                  <Button size="sm" variant="ghost" aria-expanded={expanded}
                    aria-label={t('userManagement.memberships', { name })}
                    onClick={() => setExpansion({ query, open: !expanded })}>
                    +{other.length}<ChevronDown aria-hidden="true" />
                  </Button>
                )}
              </div>
              <span className="user-role" data-role={role}>
                <Icon aria-hidden="true" />{role === 'org_admin' ? 'Admin' : t(`roles.${role}`)}
              </span>
            </div>
          );
        })}
      </div>
      <span className="user-status" data-pending={isInvited} title={isInvited ? autoT('invitation_pending_hint') : undefined}>
        {isInvited ? autoT('invitation_pending') : t('userManagement.active')}
      </span>
      {(canEdit || isRoot || canResend) && (
        <UserActions name={name} mobile={isMobile}>
          {canResend && (
            <MenuItem onClick={() => { setResendMessage(''); setResendOpen(true); }}>
              <Mail />{autoT('invitation_resend')}
            </MenuItem>
          )}
          {canEdit && userData.orgId && (
            <MenuItem onClick={() => {
              setRoleOrgId(userData.orgId);
              setPendingRole(userData.role);
              setRoleHelpOpen(false);
              setRoleModalOpen(true);
            }}>
              <Shield />{autoT('ui_3cde967bbfd0')}
            </MenuItem>
          )}
          {isRoot && !isCurrentUser && (
            <MenuItem onClick={onAssign}><Building2 />{t('userManagement.manage')}</MenuItem>
          )}
          {isRoot && (!isInvited || resetConfig.passwordResetMode !== 'email') && (
            <MenuItem onClick={() => setResetOpen(true)}><KeyRound />{autoT('ui_ac8579f409c2')}</MenuItem>
          )}
          {canEdit && (
            <MenuItem className="user-remove" onClick={onDelete}>
              {deleteAccount ? <Trash2 /> : <UserRoundMinus />}
              {t(deleteAccount ? 'accountRemoval.deleteTitle' : 'userManagement.revoke')}
            </MenuItem>
          )}
        </UserActions>
      )}
      {resetOpen && (
        <PasswordResetModal userId={userData.id} userName={name} resetConfig={resetConfig}
          onClose={() => setResetOpen(false)} showToast={showToast} />
      )}
      {resendOpen && <Modal open onClose={() => { if (!resending) setResendOpen(false); }}
        title={autoT('invitation_resend')} maxWidth="md">
        <div className="space-y-4">
          <p className="break-all">{userData.email}</p>
          <InvitationMessageField value={resendMessage} onChange={setResendMessage} />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" disabled={resending} onClick={() => setResendOpen(false)}>
              {autoT('ui_07af7cb30fca')}
            </Button>
            <Button disabled={resending} onClick={handleResend}>
              {autoT(resending ? 'invitation_sending' : 'ui_871d0f64660b')}
            </Button>
          </div>
        </div>
      </Modal>}

      {roleModalOpen && <Modal
        open
        onClose={() => { if (!savingRole) setRoleModalOpen(false); }}
        closeDisabled={savingRole}
        title={autoT('ui_3cde967bbfd0')}
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-700">
            {autoT('ui_c82711ef6dd2')}{' '}
            <span className="font-medium">{userData.name || userData.email}</span>{' '}
            {autoT('ui_42347fb498a0')}
          </p>

          {other.length > 0 ? (
            <FieldLabel>
              {t('workflow.organization')}
              <Select value={roleOrgId ?? ''} disabled={savingRole} onChange={event => {
                const access = accesses.find(item => item.orgId === event.target.value);
                if (access) {
                  setRoleOrgId(access.orgId);
                  setPendingRole(access.role);
                }
              }}>
                {accesses.map(item => <option key={item.orgId} value={item.orgId ?? ''}>{item.orgName}</option>)}
              </Select>
            </FieldLabel>
          ) : <p className="font-semibold">{orgName}</p>}
          <div>
            <div className="mb-1 flex items-center gap-2">
              <label className="block text-sm font-medium text-gray-700">
                {autoT('ui_1fca361cd80f')}
              </label>
              <button
                type="button"
                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-viridian"
                onClick={() => setRoleHelpOpen((open) => !open)}
                aria-label={t('roles.descriptions.toggle')}
                aria-expanded={roleHelpOpen}
                title={t('roles.descriptions.toggle')}
              >
                <HelpCircle className="h-4 w-4" />
              </button>
            </div>
            <select
              className="border rounded-lg px-3 py-2 w-full focus:ring-2 focus:ring-viridian focus:border-viridian"
              aria-label={autoT('ui_1fca361cd80f')}
              disabled={savingRole}
              value={pendingRole}
              onChange={(e) => setPendingRole(e.target.value as Exclude<Role, 'superadmin'>)}
            >
              <option value="user">{autoT('ui_bd26f3d230af')}</option>
              <option value="editor">Editor</option>
              <option value="org_admin">{autoT('ui_1eda23758be9')}</option>
            </select>
            {roleHelpOpen && (
              <div className="mt-3 space-y-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 text-xs text-gray-600">
                <p className="font-semibold text-gray-800">{t('roles.descriptions.title')}</p>
                <p>
                  <span className="font-medium text-gray-800">{t('roles.user')}:</span>{' '}
                  {t('roles.descriptions.user')}
                </p>
                <p>
                  <span className="font-medium text-gray-800">{t('roles.editor')}:</span>{' '}
                  {t('roles.descriptions.editor')}
                </p>
                <p>
                  <span className="font-medium text-gray-800">{t('roles.org_admin')}:</span>{' '}
                  {t('roles.descriptions.org_admin')}
                </p>
              </div>
            )}
            <p className="text-xs text-gray-500 mt-2">{autoT('ui_bba2b9362a66')}</p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t">
            <button
              className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
              disabled={savingRole}
              onClick={() => setRoleModalOpen(false)}
            >
              {autoT('ui_07af7cb30fca')}
            </button>
            <button
              className="px-4 py-2 rounded-lg bg-viridian text-white hover:bg-cambridge-blue disabled:opacity-60 disabled:cursor-not-allowed"
              disabled={savingRole || !roleAccess?.orgId || pendingRole === roleAccess.role}
              onClick={async () => {
                if (savingRole || !roleAccess?.orgId || pendingRole === 'superadmin') return;
                setSavingRole(true);
                try {
                  await updateUserApi(userData.id, { role: pendingRole, orgId: roleAccess.orgId });
                  setRoleModalOpen(false);
                  await onReload();
                  showToast(autoT('ui_d524dd5d7012'), { type: 'success' });
                } catch (err: unknown) {
                  const msg =
                    (err as { response?: { data?: { message?: unknown } } })?.response?.data
                      ?.message || autoT('ui_bcdd0620f5b9');
                  showToast(
                    Array.isArray(msg as unknown as unknown[])
                      ? (msg as unknown[]).join(', ')
                      : String(msg),
                    { type: 'error' },
                  );
                } finally {
                  setSavingRole(false);
                }
              }}
            >
              {autoT('ui_3cde967bbfd0')}
            </button>
          </div>
        </div>
      </Modal>}
    </li>
  );
}

function PasswordResetModal({
  userId,
  userName,
  resetConfig,
  onClose,
  showToast,
}: {
  userId: string;
  userName: string;
  resetConfig: PublicConfig;
  onClose: () => void;
  showToast: (msg: string, opts?: { type?: 'success' | 'error' | 'info' }) => void;
}) {
  const [resetMode, setResetMode] = useState<AdminResetActionMode>(
    resetConfig.passwordResetMode === 'email' ? 'email' : 'temporary_password',
  );
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [confirmTemporaryPassword, setConfirmTemporaryPassword] = useState('');
  const [showTemporaryPassword, setShowTemporaryPassword] = useState(false);
  const [showConfirmTemporaryPassword, setShowConfirmTemporaryPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const temporaryPasswordValidationMessage = getPasswordValidationMessage(temporaryPassword);

  useEffect(() => {
    setResetMode(resetConfig.passwordResetMode === 'email' ? 'email' : 'temporary_password');
  }, [resetConfig.passwordResetMode]);

  const sendResetEmail = async () => {
    setBusy(true);
    try {
      await adminResetPassword({ userId, mode: 'email' });
      showToast(autoT('ui_4d9d929e45c9'), { type: 'success' });
      onClose();
    } catch {
      showToast(autoT('ui_e06f0adb7deb'), { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const submitTemporaryPassword = async () => {
    if (!temporaryPassword) {
      showToast(autoT('ui_ac48d3d8da29'), { type: 'error' });
      return;
    }
    if (temporaryPassword !== confirmTemporaryPassword) {
      showToast(autoT('ui_8e0c2f68198c'), { type: 'error' });
      return;
    }
    if (temporaryPasswordValidationMessage) {
      showToast(temporaryPasswordValidationMessage, { type: 'error' });
      return;
    }
    setBusy(true);
    try {
      await adminResetPassword({
        userId,
        mode: 'temporary_password',
        temporaryPassword,
      });
      showToast(autoT('ui_3719f800953a'), { type: 'success' });
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
      showToast(
        Array.isArray(msg as unknown[])
          ? (msg as unknown[]).join(', ')
          : String(msg || 'Setzen fehlgeschlagen'),
        { type: 'error' },
      );
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (resetMode === 'email') {
      await sendResetEmail();
      return;
    }
    await submitTemporaryPassword();
  };

  return (
    <>
      <Modal open closeDisabled={busy} onClose={() => { if (!busy) onClose(); }}
        title={autoT('ui_ac8579f409c2')}
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-700">
            {autoT('ui_181ea833463f')} <span className="font-medium">{userName}</span>{' '}
            {autoT('ui_8d140d8bf587')}
          </p>

          {resetConfig.passwordResetMode === 'hybrid' && (
            <div className="space-y-2">
              <div className="text-sm font-medium text-gray-700">{autoT('ui_5dcc6d55e88c')}</div>
              <label className="flex items-start gap-2 rounded-lg border border-gray-200 px-3 py-3">
                <input
                  type="radio"
                  name={`reset-mode-${userId}`}
                  checked={resetMode === 'temporary_password'}
                  onChange={() => setResetMode('temporary_password')}
                  className="mt-1"
                />
                <span>
                  <span className="block font-medium text-gray-800">
                    {autoT('ui_7a28e7c4548f')}
                  </span>
                  <span className="block text-xs text-gray-500">{autoT('ui_b40566514b14')}</span>
                </span>
              </label>
              <label className="flex items-start gap-2 rounded-lg border border-gray-200 px-3 py-3">
                <input
                  type="radio"
                  name={`reset-mode-${userId}`}
                  checked={resetMode === 'email'}
                  onChange={() => setResetMode('email')}
                  className="mt-1"
                />
                <span>
                  <span className="block font-medium text-gray-800">
                    {autoT('ui_0cbccb90f14d')}
                  </span>
                  <span className="block text-xs text-gray-500">{autoT('ui_f78cd0b8b81d')}</span>
                </span>
              </label>
            </div>
          )}

          {resetMode === 'temporary_password' && (
            <div className="space-y-3">
              <div className="rounded-lg bg-amber-50 px-3 py-3 text-xs text-amber-900">
                {autoT('ui_ddb790431110')}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {autoT('ui_20641e4ae914')}
                </label>
                <PasswordInput
                  value={temporaryPassword}
                  onChange={(event) => setTemporaryPassword(event.target.value)}
                  visible={showTemporaryPassword}
                  onToggleVisibility={() => setShowTemporaryPassword((visible) => !visible)}
                  placeholder={autoT('ui_20641e4ae914')}
                />
                <PasswordRequirementsHint password={temporaryPassword} className="mt-2" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {autoT('ui_35229a5f4490')}
                </label>
                <PasswordInput
                  value={confirmTemporaryPassword}
                  onChange={(event) => setConfirmTemporaryPassword(event.target.value)}
                  visible={showConfirmTemporaryPassword}
                  onToggleVisibility={() => setShowConfirmTemporaryPassword((visible) => !visible)}
                  placeholder={autoT('ui_3794271cb105')}
                />
              </div>
              <button
                type="button"
                className="text-sm font-medium text-viridian hover:text-cambridge-blue"
                onClick={() => {
                  const generated = buildTemporaryPassword();
                  setTemporaryPassword(generated);
                  setConfirmTemporaryPassword(generated);
                }}
              >
                {autoT('ui_6669229e0285')}
              </button>
            </div>
          )}

          {resetMode === 'email' && (
            <div className="rounded-lg bg-gray-50 px-3 py-3 text-sm text-gray-600">
              {autoT('ui_ca1c655804a0')}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t">
            <button
              className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
              onClick={() => {
                if (!busy) onClose();
              }}
            >
              {autoT('ui_07af7cb30fca')}
            </button>
            <button
              className="px-4 py-2 rounded-lg bg-viridian text-white hover:bg-cambridge-blue disabled:opacity-60 disabled:cursor-not-allowed"
              disabled={
                busy ||
                (resetMode === 'temporary_password' && Boolean(temporaryPasswordValidationMessage))
              }
              onClick={() => {
                void submit();
              }}
            >
              {resetMode === 'temporary_password'
                ? autoT('ui_7a28e7c4548f')
                : autoT('ui_691ad4def207')}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}

function PasswordInput({
  value,
  visible,
  placeholder,
  onChange,
  onToggleVisibility,
}: {
  value: string;
  visible: boolean;
  placeholder: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onToggleVisibility: () => void;
}) {
  return (
    <div className="relative">
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete="new-password"
        className="w-full border rounded-lg px-3 py-2 pr-11 focus:ring-2 focus:ring-viridian focus:border-viridian"
      />
      <button
        type="button"
        onClick={onToggleVisibility}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-gray-500 hover:text-viridian"
        aria-label={visible ? autoT('ui_79de9effdeda') : autoT('ui_07039cae9ab7')}
        title={visible ? autoT('ui_79de9effdeda') : autoT('ui_07039cae9ab7')}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
