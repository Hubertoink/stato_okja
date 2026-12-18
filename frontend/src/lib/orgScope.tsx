import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { activateOrgFilters } from './orgFilters';
import { api } from './api';
import { useAuth } from './auth';
import { getStoredAuthToken } from './authStorage';

type OrgScopeValue = string | null | undefined;
interface OrgScopeState {
  scope: OrgScopeValue; // undefined=legacy/none (treated as null for superadmin), null=no-org, string=orgId
  ready: boolean;
  switching: boolean;
  setScope: (v: OrgScopeValue) => void;
  clear: () => void;
}

const OrgScopeCtx = createContext<OrgScopeState | undefined>(undefined);

const LEGACY_KEY = 'x_org_scope';
const storageKeyFor = (userId?: string | null) => userId ? `x_org_scope:${userId}` : LEGACY_KEY;

function applyOrgScopeHeader(nextScope: OrgScopeValue) {
  if (typeof nextScope === 'undefined') {
    delete api.defaults.headers.common['X-Org-Scope'];
  } else if (nextScope === null) {
    api.defaults.headers.common['X-Org-Scope'] = 'null';
  } else {
    api.defaults.headers.common['X-Org-Scope'] = nextScope;
  }
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = (token || '').split('.');
    if (parts.length < 2) return null;
    // base64url decode
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    const json = atob(padded);
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function userIdFromStoredToken(): string | null {
  try {
    const token = getStoredAuthToken();
    if (!token) return null;
    const payload = decodeJwtPayload(token);
    const sub = payload?.sub;
    return typeof sub === 'string' && sub.length ? sub : null;
  } catch {
    return null;
  }
}

// Read persisted scope synchronously to avoid initial flash to global for superadmin
const initialStoredScope: OrgScopeValue = (() => {
  try {
    // Best effort: if we have a stored auth token, decode userId (sub) and read the per-user scope key.
    // This prevents a flash back to global on refresh for superadmins.
    const uid = userIdFromStoredToken();
    const primaryKey = uid ? storageKeyFor(uid) : LEGACY_KEY;
    let raw = localStorage.getItem(primaryKey);
    // Fallback to legacy key if per-user is missing (supports migration / older sessions)
    if (raw === null && primaryKey !== LEGACY_KEY) raw = localStorage.getItem(LEGACY_KEY);
    if (raw === null) return undefined; // no persisted choice
    if (raw === 'null') return null;
    return raw; // orgId string
  } catch {
    return undefined;
  }
})();

// Apply initial header immediately so first requests (before provider effects run) use the stored scope
try {
  applyOrgScopeHeader(initialStoredScope);
} catch { /* ignore */ }

export function OrgScopeProvider({ children }: { children: React.ReactNode }) {
  const { user, loading, updateSessionUser } = useAuth();
  const [scope, setScopeState] = useState<OrgScopeValue>(initialStoredScope);
  const [initializedUserId, setInitializedUserId] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const qc = useQueryClient();
  const current = useRef<{ userId: string; scope: OrgScopeValue } | null>(null);
  const switchRunIdRef = useRef(0);
  const previousUserRef = useRef<{ id: string; orgId: string | null; role: string } | null>(null);

  const activate = useCallback((userId: string, next: OrgScopeValue) => {
    const previous = current.current;
    if (previous?.userId === userId && previous.scope === next) return;
    const changing = !!previous && previous.userId === userId;
    if (changing) {
      const oldKey = orgKey(previous.scope);
      const nextKey = orgKey(next);
      void qc.cancelQueries({ predicate: q => q.queryKey[1] === oldKey });
      // Let the new outlet fetch only the queries it actually uses.
      void qc.invalidateQueries({ predicate: q => q.queryKey[1] === nextKey, refetchType: 'none' });
      setSwitching(true);
      const run = ++switchRunIdRef.current;
      requestAnimationFrame(() => {
        if (switchRunIdRef.current === run) setSwitching(false);
      });
    }
    activateOrgFilters(userId, orgKey(next), changing);
    current.current = { userId, scope: next };
    applyOrgScopeHeader(next);
    setScopeState(next);
    setInitializedUserId(userId);
  }, [qc]);

  // Load persisted scope on mount and whenever user changes
  useEffect(() => {
    // During initial auth hydration, `user` can be null even though a valid token exists.
    // Do NOT clear scope in that case; otherwise early queries (e.g. Calendar) will run as GLOBAL.
    if (!user) {
      if (loading) return;
      current.current = null;
      setSwitching(false);
      applyOrgScopeHeader(undefined);
      setInitializedUserId(null);
      setScopeState(undefined);
      try { localStorage.removeItem(LEGACY_KEY); } catch { /* ignore */ }
      previousUserRef.current = null;
      return;
    }

    const previousUser = previousUserRef.current;
    const key = storageKeyFor(user.id);
    // Migrate legacy key -> user-specific key if needed
    try {
      const legacyRaw = localStorage.getItem(LEGACY_KEY);
      const existingPerUser = localStorage.getItem(key);
      if (legacyRaw !== null && existingPerUser === null) {
        localStorage.setItem(key, legacyRaw);
        localStorage.removeItem(LEGACY_KEY);
      }
    } catch { /* ignore */ }

    // Load user-specific stored selection
    let parsed: OrgScopeValue = undefined;
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) parsed = undefined; else if (raw === 'null') parsed = null; else parsed = raw;
    } catch { parsed = undefined; }

    // A profile refresh in one tab must not pick up a second tab's selection.
    if (current.current?.userId === user.id) parsed = current.current.scope;

    if (user.role === 'superadmin') {
      // Superadmin: do NOT allow implicit "global" scope.
      // If nothing is stored, default to null (superadmin area without tenant data).
      const next = (typeof parsed === 'undefined') ? null : parsed;
      activate(user.id, next);
      try { localStorage.setItem(key, next === null ? 'null' : String(next)); } catch { /* ignore */ }
      previousUserRef.current = { id: user.id, orgId: user.orgId ?? null, role: user.role };
      return;
    }

    const roleOrOrgChangedForSameUser = !!previousUser && previousUser.id === user.id && (
      previousUser.role !== user.role ||
      previousUser.orgId !== (user.orgId ?? null)
    );

    // A non-superadmin can only select an explicitly assigned membership. This
    // deliberately does not inherit a parent or child organization scope.
    const memberships = user.memberships || [];
    const ownScope = user.orgId ?? memberships[0]?.orgId ?? null;
    const requestedScope = !roleOrOrgChangedForSameUser && typeof parsed === 'string'
      ? parsed
      : null;
    const selectedScope = requestedScope && memberships.some((membership) => membership.orgId === requestedScope)
      ? requestedScope
      : ownScope;
    const selectedMembership = memberships.find(membership => membership.orgId === selectedScope);
    activate(user.id, selectedScope);
    previousUserRef.current = { id: user.id, orgId: selectedScope, role: selectedMembership?.role ?? user.role };
    if (selectedMembership && (user.orgId !== selectedScope || user.role !== selectedMembership.role)) {
      updateSessionUser({ ...user, orgId: selectedScope, orgName: selectedMembership.orgName, role: selectedMembership.role });
    }

    try { localStorage.setItem(key, selectedScope === null ? 'null' : selectedScope); } catch { /* ignore */ }
  }, [user?.id, user?.role, user?.orgId, user?.memberships, loading, activate]);

  // Apply the org scope header before regular query effects run.
  useLayoutEffect(() => {
    applyOrgScopeHeader(scope);
  }, [scope]);

  const setScope = useCallback((v: OrgScopeValue) => {
    if (!user || v === current.current?.scope) return;
    activate(user.id, v);
    if (user && typeof v === 'string' && user.role !== 'superadmin') {
      const membership = user.memberships?.find((item) => item.orgId === v);
      if (membership) {
        updateSessionUser({
          ...user,
          orgId: membership.orgId,
          orgName: membership.orgName,
          role: membership.role,
        });
      }
    }
    try {
      const key = storageKeyFor(user?.id);
      if (typeof v === 'undefined') localStorage.removeItem(key);
      else if (v === null) localStorage.setItem(key, 'null');
      else localStorage.setItem(key, v);
    } catch { /* ignore */ }
  }, [user, activate, updateSessionUser]);

  const value = useMemo<OrgScopeState>(() => ({
    scope,
    ready: typeof scope !== 'undefined',
    switching,
    setScope,
    clear: () => setScope(undefined),
  }), [scope, switching, setScope]);

  return <OrgScopeCtx.Provider value={value}>{(!user || initializedUserId === user.id) && children}</OrgScopeCtx.Provider>;
}

export function useOrgScope() {
  const ctx = useContext(OrgScopeCtx);
  if (!ctx) throw new Error('useOrgScope must be used within OrgScopeProvider');
  return ctx;
}

/**
 * Returns a stable string representation of the current org scope for use in query keys.
 * This ensures each org scope has its own cache entries.
 */
export function useOrgScopeKey(): string {
  return orgKey(useOrgScope().scope);
}

function orgKey(scope: OrgScopeValue) {
  return typeof scope === 'undefined' ? '__GLOBAL__' : scope === null ? '__NULL__' : scope;
}

export function useOrgScopeReady(): boolean {
  const { ready } = useOrgScope();
  return ready;
}

export function useOrgScopedQueryState() {
  const { scope, ready, switching } = useOrgScope();
  const scopeKey = useOrgScopeKey();
  return { scope, scopeKey, ready, switching };
}
