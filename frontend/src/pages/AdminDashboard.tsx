import { useQuery } from '@tanstack/react-query';
import { Building2, ChevronRight, LogIn, Mail, RefreshCw, Server, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import AdminKpiCard from '@/components/AdminKpiCard';
import { administrationItems } from '@/components/shell/navigationItems';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';
import { usePublicConfig } from '@/lib/publicConfig';

type Overview = { organizations: number; users: number; invited: number; logins: number };
type Health = { status: string; version: string };

export default function AdminDashboard() {
  const { t, i18n } = useTranslation('common');
  const overview = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get<Overview>('/audit/overview')).data,
    staleTime: 0,
    retry: false,
  });
  const health = useQuery({
    queryKey: ['admin-health'],
    queryFn: async () => (await api.get<Health>('/health')).data,
    staleTime: 0,
    retry: false,
  });
  const config = usePublicConfig();
  const queries = [overview, health, config];
  const busy = queries.some(query => query.isFetching);
  const number = new Intl.NumberFormat(i18n.language);
  const count = (key: keyof Overview) => overview.data && !overview.isError
    ? number.format(overview.data[key]) : '–';
  const status = (ok: boolean) => (
    <span className={ok ? 'text-[var(--status-success-text)]' : 'text-[var(--status-danger-text)]'}>
      {t(ok ? 'adminDashboard.online' : 'adminDashboard.offline')}
    </span>
  );
  const settings = config.isError ? undefined : config.data;
  const rows = [
    [t('adminDashboard.server'), health.isPending ? '–' : status(!health.isError && health.data?.status === 'ok')],
    [t('adminDashboard.database'), overview.isSuccess ? status(true) : '–'],
    [t('adminDashboard.version'), health.data?.version ?? '–'],
    [t('adminDashboard.twoFactor'), settings ? t(settings.twoFactorEnabled ? 'adminDashboard.active' : 'adminDashboard.inactive') : '–'],
    [t('adminDashboard.provisioning'), settings ? t(settings.userProvisioningMode === 'local' ? 'adminDashboard.local' : 'adminDashboard.email') : '–'],
  ] as const;

  return (
    <div className="mx-auto max-w-6xl space-y-6 sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl sm:text-3xl font-bold text-viridian">{t('adminDashboard.title')}</h2>
        <Button variant="secondary" aria-label={t('adminDashboard.refresh')} disabled={busy} onClick={() => queries.forEach(query => void query.refetch())}>
          <RefreshCw aria-hidden="true" className={busy ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">{t('adminDashboard.refresh')}</span>
        </Button>
      </div>
      {queries.some(query => query.isError) && (
        <p role="alert" className="text-sm text-[var(--status-danger-text)]">{t('adminDashboard.failed')}</p>
      )}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-busy={busy}>
        <AdminKpiCard icon={Building2} label={t('userMenu.organizations')} value={count('organizations')} />
        <AdminKpiCard icon={Users} label={t('userMenu.users')} value={count('users')} accent="bg-blue-100 text-blue-600" />
        <AdminKpiCard icon={Mail} label={t('adminDashboard.invited')} value={count('invited')} accent="bg-amber-100 text-amber-600" />
        <AdminKpiCard icon={LogIn} label={t('adminDashboard.logins')} value={count('logins')} accent="bg-violet-100 text-violet-600" />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <section className="system-data-panel overflow-hidden rounded-xl border shadow-sm">
          <h3 className="system-data-panel-header border-b px-5 py-4 font-semibold">{t('shell.administration')}</h3>
          <div className="divide-y divide-[var(--border-subtle)]">
            {administrationItems('superadmin', t).map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} className="flex min-h-14 items-center gap-3 px-5 py-3 text-sm font-medium hover:bg-[var(--interactive-soft)]">
                <Icon className="h-5 w-5 text-viridian" aria-hidden="true" />
                {label}
                <ChevronRight className="ml-auto h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
        <section className="system-data-panel overflow-hidden rounded-xl border shadow-sm">
          <h3 className="system-data-panel-header flex items-center gap-2 border-b px-5 py-4 font-semibold">
            <Server className="h-5 w-5 text-viridian" aria-hidden="true" />{t('adminDashboard.system')}
          </h3>
          <dl className="divide-y divide-[var(--border-subtle)]">
            {rows.map(([label, value]) => (
              <div key={label} className="flex min-h-14 flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <dt className="text-[var(--text-secondary)]">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
