import { useId, useState } from 'react';
import { KeyRound, Mail, Pencil, Shield, User as UserIcon } from 'lucide-react';
import { autoT } from '@/i18n/auto';
import { useAuth, type Role } from '@/lib/auth';
import { getEmailValidationMessage } from '@/lib/emailValidation';
import { invitationFeedback } from '@/lib/invitationFeedback';
import { createLocalUserApi, inviteUserApi, type OrgDto } from '@/lib/orgs';
import { getPasswordValidationMessage } from '@/lib/passwordPolicy';
import type { PublicConfig } from '@/lib/publicConfig';
import { InvitationMessageField } from './InvitationMessageField';
import Modal from './Modal';
import PasswordRequirementsHint from './PasswordRequirementsHint';
import { useToast } from './Toast';
import { Button } from './ui/Button';
import { FieldError, FieldLabel, Input, Select } from './ui/Field';

interface CreateUserModalProps {
  orgs: OrgDto[];
  initialOrgId?: string;
  publicConfig: PublicConfig;
  onClose: () => void;
  onCreated: () => void;
}

export default function CreateUserModal({
  orgs, initialOrgId = '', publicConfig, onClose, onCreated,
}: CreateUserModalProps) {
  const id = useId();
  const { user } = useAuth();
  const { showToast } = useToast();
  const localProvisioning = publicConfig.userProvisioningMode === 'local';
  const canChooseOrg = user?.role === 'superadmin';
  const [personalMessage, setPersonalMessage] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Exclude<Role, 'superadmin'>>('user');
  const [selectedOrgId, setSelectedOrgId] = useState(initialOrgId);
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [creating, setCreating] = useState(false);

  const targetOrgId = canChooseOrg ? selectedOrgId : (user?.orgId ?? '');
  const availableOrgs = canChooseOrg ? orgs : orgs.filter(org => org.id === targetOrgId);
  const emailValidationMessage = getEmailValidationMessage(email);

  const handleCreate = async () => {
    if (creating || !email.trim() || !targetOrgId) return;
    if (emailValidationMessage) return;
    if (
      localProvisioning &&
      (!temporaryPassword || getPasswordValidationMessage(temporaryPassword))
    )
      return;

    setCreating(true);
    try {
      let invitationMessage = '';
      if (localProvisioning) {
        await createLocalUserApi({
          email: email.trim(),
          name: name.trim() || email.split('@')[0],
          role,
          orgId: targetOrgId,
          temporaryPassword,
        });
      } else {
        const invitation = await inviteUserApi({
          email: email.trim(),
          name: name.trim() || email.split('@')[0],
          role,
          orgId: targetOrgId,
          message: personalMessage,
        });
        invitationMessage = invitationFeedback(invitation);
      }

      onCreated();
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

  return (
    <Modal
      open
      onClose={onClose}
      title={
        localProvisioning
          ? autoT('ui_d18b3ef3514d')
          : autoT('ui_be454fe3dbfd')
      }
      maxWidth="lg"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4">
          <div>
            <FieldLabel htmlFor={id + '-name'} className="mb-1">{autoT('ui_709a23220f2c')}</FieldLabel>
            <Input
              id={id + '-name'}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full"
              placeholder={autoT('ui_57d950a48336')}
            />
            <p className="mt-1 text-xs text-[var(--text-muted)]">{autoT('ui_14c8987e027b')}</p>
          </div>
          <div>
            <FieldLabel htmlFor={id + '-email'} className="mb-1">{autoT('ui_9811c39359c5')}</FieldLabel>
            <Input
              id={id + '-email'}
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

        {!localProvisioning && (
          <InvitationMessageField value={personalMessage} onChange={setPersonalMessage} />
        )}
        {localProvisioning && (
          <div className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3">
            <FieldLabel htmlFor={id + '-password'} className="mb-1 text-[var(--status-warning-text)]">
              {autoT('ui_c07dc032f12a')}
            </FieldLabel>
            <Input
              id={id + '-password'}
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
            <FieldLabel htmlFor={id + '-org'} className="mb-1">{autoT('ui_695feaaed412')}</FieldLabel>
            <Select
              id={id + '-org'}
              className="w-full"
              value={targetOrgId}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              disabled={!canChooseOrg}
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
            <FieldLabel htmlFor={id + '-role'} className="mb-1">{autoT('ui_6237f0afe77f')}</FieldLabel>
            <Select
              id={id + '-role'}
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
          <Button variant="secondary" onClick={onClose}>
            {autoT('ui_07af7cb30fca')}
          </Button>
          <Button
            disabled={
              !email.trim() ||
              Boolean(emailValidationMessage) ||
              !targetOrgId ||
              creating ||
              (localProvisioning &&
                (!temporaryPassword || Boolean(getPasswordValidationMessage(temporaryPassword))))
            }
            onClick={handleCreate}
          >
            {creating && (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            )}
            {localProvisioning ? (
              <KeyRound className="w-4 h-4" />
            ) : (
              <Mail className="w-4 h-4" />
            )}
            {localProvisioning
              ? autoT('ui_464d554f6c6d')
              : autoT('ui_39e31ae7a854')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
