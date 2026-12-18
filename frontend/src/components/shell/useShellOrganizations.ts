import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { listAccessibleOrgs, listOrgs } from '@/lib/orgs';

// The switcher, header and banner use the same account-wide list. Refresh
// when membership changes, without refetching on every active role change.
export function useShellOrganizations(enabled: boolean) {
  const { user } = useAuth();
  const superadmin = user?.role === 'superadmin';
  return useQuery({
    queryKey: [
      'sidebar-organizations',
      user?.id,
      superadmin ? 'all' : (user?.memberships?.map((m) => m.orgId).sort() ?? []),
    ],
    queryFn: () => (superadmin ? listOrgs() : listAccessibleOrgs()),
    enabled: enabled && !!user,
    staleTime: 60_000,
  });
}
