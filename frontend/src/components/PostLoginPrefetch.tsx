import { useEffect, useState } from 'react';
import { useIsRestoring, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { useOrgScopedQueryState } from '@/lib/orgScope';
import { activityPageQuery } from '@/lib/activities';
import { activityListParams, loadActivitiesFilters } from '@/lib/activitiesFilterStorage';
import DemoSplashScreen from '@/demo/DemoSplashScreen';
import { demoModeEnabled } from '@/demo/config';

export default function PostLoginPrefetch({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { scope, scopeKey, ready, switching } = useOrgScopedQueryState();
  const qc = useQueryClient();
  const restoring = useIsRestoring();
  const [demoStarting, setDemoStarting] = useState(demoModeEnabled);

  useEffect(() => {
    if (!user || restoring || !ready || switching || !scope) return;
    // Give the current screen priority. A mounted list (including a deep
    // link with temporary filters) already requested exactly what it needs.
    const timer = window.setTimeout(() => {
      setDemoStarting(false);
      if (qc.getQueryCache().find({ queryKey: ['activities', scopeKey, 'paged'], exact: false }))
        return;
      const params = activityListParams(loadActivitiesFilters());
      void qc.prefetchQuery({ ...activityPageQuery(params, 1, 50, scope, scopeKey), retry: false });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [user?.id, restoring, qc, scope, scopeKey, ready, switching]);

  return (
    <>
      {children}
      {demoModeEnabled && <DemoSplashScreen open={demoStarting && !!scope && !switching} />}
    </>
  );
}
