import { useEffect, useMemo, useState } from 'react';
import Modal from '@/components/Modal';
import { listOrgs, createOrgApi, type OrgDto } from '@/lib/orgs';
import { useAuth, type Role } from '@/lib/auth';
import { fetchUserMemberships, type UserOrganizationMembership } from '@/lib/users';
import { autoT } from '@/i18n/auto';
import { Button, CloseButton } from '@/components/ui/Button';
import { FieldLabel, Input, Select } from '@/components/ui/Field';

type OrgRole = Exclude<Role, 'superadmin'>;

export default function AssignOrgModal({
  open,
  onClose,
  userName,
  userId,
  onAssign,
  currentOrgId,
  protectRoles,
  onRemoveMembership,
}: {
  open: boolean;
  onClose: () => void;
  userName: string;
  userId: string;
  currentOrgId?: string;
  protectRoles?: boolean;
  onAssign: (changes: { orgId: string; role: OrgRole }[]) => Promise<void>;
  onRemoveMembership?: (orgId: string) => Promise<void> | void;
}) {
  const [orgs, setOrgs] = useState<OrgDto[]>([]);
  const [memberships, setMemberships] = useState<UserOrganizationMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [selectedOrgIds, setSelectedOrgIds] = useState<string[]>([]);
  const [roleChanges, setRoleChanges] = useState<Record<string, OrgRole>>({});
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newParentId, setNewParentId] = useState<string | ''>('');
  const [removingOrgId, setRemovingOrgId] = useState<string | null>(null);
  const [membershipPendingRemoval, setMembershipPendingRemoval] = useState<UserOrganizationMembership | null>(null);
  const [membershipError, setMembershipError] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('recent_org_ids') || '[]');
    } catch {
      return [];
    }
  });

  const { user } = useAuth();
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const [availableOrgs, existingMemberships] = await Promise.all([
          user?.role === 'superadmin'
            ? listOrgs()
            : Promise.resolve((user?.memberships || []).map((membership) => ({
              id: membership.orgId,
              name: membership.orgName,
            }))),
          fetchUserMemberships(userId),
        ]);
        if (cancelled) return;
        setOrgs(availableOrgs);
        setMemberships(existingMemberships);
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [open, user?.id, user?.role, user?.memberships, userId]);

  useEffect(() => {
    if (!open) return;
    setSelectedOrgIds([]);
    setRoleChanges({});
    setQ('');
  }, [open]);

  const idToOrg = useMemo(() => new Map(orgs.map((o) => [o.id, o] as const)), [orgs]);
  const breadcrumbFor = (o: OrgDto) => {
    if (o.path) {
      const parts = o.path.split('/').filter(Boolean);
      const labels = parts.map((id) => idToOrg.get(id)?.name || id);
      return labels.join(' / ');
    }
    // fallback: build via parent links if available
    const labels: string[] = [];
    const seen = new Set<string>();
    let cur: OrgDto | undefined = o;
    while (cur && cur.parentId && !seen.has(cur.id)) {
      seen.add(cur.id);
      const p = idToOrg.get(cur.parentId as string);
      if (!p) break;
      labels.unshift(p.name);
      cur = p;
    }
    labels.push(o.name);
    return labels.join(' / ');
  };

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return orgs.filter((o) => {
      if (!term) return true;
      const breadcrumb = breadcrumbFor(o);
      return (o.name || '').toLowerCase().includes(term) || breadcrumb.toLowerCase().includes(term);
    });
  }, [orgs, memberships, q, breadcrumbFor]);

  const recentOrgs = useMemo(
    () => recent
      .map((id) => orgs.find((o) => o.id === id))
      .filter((org): org is OrgDto => Boolean(org) && !memberships.some((membership) => membership.orgId === org?.id && membership.status === 'active')),
    [recent, orgs, memberships],
  );

  const currentRoles = new Map(memberships
    .filter(item => item.status === 'active')
    .map(item => [item.orgId, item.role]));
  const changes = orgs.flatMap(({ id: orgId }) => {
    const current = currentRoles.get(orgId);
    if (orgId === currentOrgId || (current && protectRoles)) return [];
    if (!current && !selectedOrgIds.includes(orgId)) return [];
    const role = roleChanges[orgId] ?? current ?? 'user';
    return current === role ? [] : [{ orgId, role }];
  });

  async function handleAssign() {
    if (saving || !changes.length) return;
    setSaving(true);
    try {
      await onAssign(changes);
    } finally {
      setSaving(false);
    }
    // persist recent
    if (selectedOrgIds.length) {
      const next = [...selectedOrgIds, ...recent.filter((x) => !selectedOrgIds.includes(x))].slice(0, 5);
      setRecent(next);
      try {
        localStorage.setItem('recent_org_ids', JSON.stringify(next));
      } catch (_e) {
        /* ignore */
      }
    }
  }

  function requestRemoveMembership(membership: UserOrganizationMembership) {
    if (!onRemoveMembership || removingOrgId) return;
    setMembershipError(null);
    setMembershipPendingRemoval(membership);
  }

  async function confirmRemoveMembership() {
    const membership = membershipPendingRemoval;
    if (!membership || !onRemoveMembership || removingOrgId) return;
    setRemovingOrgId(membership.orgId);
    try {
      await onRemoveMembership(membership.orgId);
      setMemberships((current) => current.filter((item) => item.orgId !== membership.orgId));
      setRoleChanges(current => {
        const next = { ...current };
        delete next[membership.orgId];
        return next;
      });
      setMembershipPendingRemoval(null);
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
      setMembershipError(Array.isArray(message) ? message.join(', ') : String(message || 'Zugang konnte nicht entfernt werden.'));
    } finally {
      setRemovingOrgId(null);
    }
  }

  async function handleCreate() {
    if (!newName.trim()) return;
    const parentId =
      user?.role === 'superadmin'
        ? newParentId || null
        : (newParentId as string) || (user?.orgId as string | undefined) || null;
    const org = await createOrgApi(newName.trim(), parentId);
    // refresh list based on role
    if (user?.role === 'superadmin') {
      const all = await listOrgs();
      setOrgs(all);
    } else {
      setOrgs((user?.memberships || []).map((membership) => ({
        id: membership.orgId,
        name: membership.orgName,
      })));
    }
    setSelectedOrgIds((current) => [...current, org.id]);
    setCreating(false);
    setNewName('');
    setNewParentId('');
  }

  return (
    <>
      <Modal
        open={open}
        onClose={() => { if (!saving && !removingOrgId) onClose(); }}
        closeDisabled={saving || !!removingOrgId}
        title={`Organisationszugänge verwalten – ${userName}`}
        maxWidth="xl"
      >
      {loadError ? <p role="alert">Organisationszugänge konnten nicht geladen werden. Bitte erneut öffnen.</p> : (
      <fieldset disabled={saving || loading || !!removingOrgId} className="min-w-0 space-y-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3 text-sm text-[var(--text-secondary)]">
          Wähle die Organisationen und die jeweilige Rolle aus. Über das X kannst du einzelne Zugänge nach Bestätigung entziehen.
          {currentOrgId && ' Den aktuellen Zugang verwaltest du im Aktionsmenü der Benutzerliste.'}
        </div>
        <Input
          aria-label={autoT('ui_94116b877ab6')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={autoT('ui_94116b877ab6')}
          autoFocus
        />
        {/* Quick create toggle */}
        <div>
          <button
            type="button"
            className="text-sm text-viridian underline"
            onClick={() => setCreating((v) => !v)}
          >
            {creating ? autoT('ui_50a05604e20c') : autoT('ui_7080a85ff9d5')}
          </button>
        </div>
        {creating && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-2)] p-3">
            <FieldLabel className="mb-1">{autoT('ui_709a23220f2c')}</FieldLabel>
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreate();
                }
              }}
              className="mb-2"
              placeholder={autoT('ui_62c2a0bd008d')}
            />
            <FieldLabel className="mb-1">{autoT('ui_734823106a0b')}</FieldLabel>
            <Select
              value={
                user?.role !== 'superadmin' && !newParentId
                  ? ((user?.orgId as string | undefined) ?? '')
                  : newParentId
              }
              onChange={(e) => setNewParentId(e.target.value)}
            >
              {user?.role === 'superadmin' && <option value="">{autoT('ui_b2e9a7616515')}</option>}
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </Select>
            <div className="mt-3 flex items-center gap-2">
              <Button onClick={handleCreate} disabled={!newName.trim()} size="sm">
                {autoT('ui_dbc9fb8c7424')}
              </Button>
              <Button onClick={() => setCreating(false)} size="sm" variant="secondary">
                {autoT('ui_07af7cb30fca')}
              </Button>
            </div>
          </div>
        )}

        {/* Recently used */}
        {recentOrgs.length > 0 && (
          <div>
            <div className="mb-1 text-xs text-[var(--text-muted)]">{autoT('ui_72885290a91b')}</div>
            <div className="flex flex-wrap gap-2">
              {recentOrgs.map((o) => (
                <button
                  key={o.id}
                  className={`rounded-full border px-2 py-1 text-xs transition-colors ${selectedOrgIds.includes(o.id) ? 'border-viridian bg-viridian text-white' : 'border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:bg-[var(--interactive-soft)]'}`}
                  onClick={() => setSelectedOrgIds((current) => current.includes(o.id) ? current.filter((id) => id !== o.id) : [...current, o.id])}
                >
                  {o.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* List */}
        <div className="max-h-[40vh] divide-y divide-[var(--border-subtle)] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] scrollbar-hide">
          {loading && (
            <div className="p-3 text-[var(--text-muted)]">{autoT('ui_240c23fcdd31')}</div>
          )}
          {!loading && filtered.length === 0 && (
            <div className="p-3 text-[var(--text-muted)]">{autoT('ui_921d42241b62')}</div>
          )}
          {!loading &&
            filtered.map((o) => {
              const membership = memberships.find((item) => item.orgId === o.id && item.status === 'active');
              const selected = selectedOrgIds.includes(o.id);
              const isAssigned = Boolean(membership);
              const breadcrumb = breadcrumbFor(o);
              return (
                <div
                  key={o.id}
                  className={`flex flex-wrap items-center gap-2 px-3 py-2 transition-colors ${isAssigned ? 'bg-[var(--surface-2)]' : 'hover:bg-[var(--interactive-soft)] active:bg-[var(--interactive-soft-strong)]'}`}
                >
                  <label className={`flex min-w-0 basis-40 grow items-center gap-2 ${isAssigned ? 'cursor-default' : 'cursor-pointer'}`}>
                    <input
                      type="checkbox"
                      className="accent-viridian"
                      checked={isAssigned || selected}
                      disabled={isAssigned || currentOrgId === o.id}
                      onChange={() => setSelectedOrgIds((current) => current.includes(o.id) ? current.filter((id) => id !== o.id) : [...current, o.id])}
                    />
                    <div className="min-w-0 truncate">
                      <div className="text-sm font-medium text-[var(--text-primary)]">
                        {o.name}
                      </div>
                      {breadcrumb !== o.name && (
                        <div className="truncate text-xs text-[var(--text-muted)]" title={breadcrumb}>
                          {breadcrumb}
                        </div>
                      )}
                    </div>
                  </label>
                  {(isAssigned || selected) && (
                    <Select
                      className="!w-auto max-w-full"
                      aria-label={`Rolle für ${o.name}`}
                      value={roleChanges[o.id] ?? membership?.role ?? 'user'}
                      disabled={o.id === currentOrgId || (isAssigned && protectRoles)}
                      onChange={event => {
                        const role = event.target.value as OrgRole;
                        setRoleChanges(current => ({ ...current, [o.id]: role }));
                      }}
                    >
                      <option value="user">Benutzer</option>
                      <option value="editor">Editor</option>
                      <option value="org_admin">Admin</option>
                    </Select>
                  )}
                  {membership && onRemoveMembership && o.id !== currentOrgId && (
                    <CloseButton
                      aria-label={`Zugang zu ${membership.orgName} entfernen`}
                      title={`Zugang zu ${membership.orgName} entfernen`}
                      size="icon-compact"
                      disabled={removingOrgId === membership.orgId}
                      onClick={() => requestRemoveMembership(membership)}
                    />
                  )}
                </div>
              );
            })}
        </div>

        <div className="-mx-4 mt-3 sticky bottom-0 flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-2 pb-safe md:-mx-6 md:px-6">
          <Button size="sm" variant="secondary" onClick={onClose}>
            {autoT('ui_07af7cb30fca')}
          </Button>
          <Button size="sm" disabled={!changes.length || saving} onClick={handleAssign}>
            {saving ? 'Wird gespeichert …' : 'Zugänge speichern'}
          </Button>
        </div>
      </fieldset>
      )}
      </Modal>
      <Modal
        open={Boolean(membershipPendingRemoval)}
        onClose={() => {
          if (!removingOrgId) setMembershipPendingRemoval(null);
        }}
        title="Organisationszugang entziehen"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">
            Möchtest du <strong className="text-[var(--text-primary)]">{userName}</strong> den Zugang zu
            {' '}<strong className="text-[var(--text-primary)]">{membershipPendingRemoval?.orgName}</strong> entziehen?
          </p>
          <div className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger-text)]">
            Das Benutzerkonto und Zugänge zu anderen Organisationen bleiben erhalten.
          </div>
          {membershipError && <p className="text-sm text-[var(--status-danger-text)]">{membershipError}</p>}
          <div className="flex justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
            <Button
              size="sm"
              variant="secondary"
              disabled={Boolean(removingOrgId)}
              onClick={() => setMembershipPendingRemoval(null)}
            >
              Abbrechen
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={Boolean(removingOrgId)}
              onClick={() => void confirmRemoveMembership()}
            >
              {removingOrgId ? 'Wird entzogen …' : 'Zugang entziehen'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
