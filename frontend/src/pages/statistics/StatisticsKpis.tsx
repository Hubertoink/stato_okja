import { useTranslation } from 'react-i18next';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { autoT } from '@/i18n/auto';
import { getCurrentIntlLocale } from '@/i18n/formatters';
import type { OrganizationClosureStateFilter } from '@/lib/orgs';
import type { StatsOverviewResponse } from './types';
import { useMemo, type ComponentProps } from 'react';
import { CalendarDays, CalendarOff, Clock3, Gauge, UsersRound, type LucideIcon } from 'lucide-react';
import { KpiTrend, weekRange } from './KpiTrend';
import { kpiWeeks } from './kpiWeeks';

export function StatisticsKpis({
  showAverage,
  onShowAverageChange,
  summary,
  timeseries,
  from,
  to,
  selectedClosureState,
  averageActivitiesPerWeek,
  totalParticipantsPerHour,
  averageHoursPerActivity,
  formatNumber,
}: {
  showAverage: boolean;
  onShowAverageChange: (showAverage: boolean) => void;
  summary?: StatsOverviewResponse['summary'];
  timeseries?: StatsOverviewResponse['participantsTimeseries'];
  from?: string;
  to?: string;
  selectedClosureState?: OrganizationClosureStateFilter;
  averageActivitiesPerWeek: number;
  totalParticipantsPerHour: number;
  averageHoursPerActivity: number;
  formatNumber: (value?: number) => string;
}) {
  const { t } = useTranslation('common');
  const weeks = useMemo(() => kpiWeeks(timeseries ?? [], from, to), [timeseries, from, to]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-end gap-3 mb-4" data-pdf-section>
        {weeks.length > 0 && (
          <span className="mr-auto text-xs text-[var(--text-muted)]">
            {t('workflow.weeklyTrend')} · {weekRange(weeks[0], weeks[weeks.length - 1])}
          </span>
        )}
        <SegmentedControl<'absolute' | 'average'>
          ariaLabel={`${autoT('ui_ffa660db79fb')} / ${autoT('ui_388b22eb70db')}`}
          onChange={(mode) => onShowAverageChange(mode === 'average')}
          options={[
            { value: 'absolute', label: autoT('ui_ffa660db79fb') },
            { value: 'average', label: autoT('ui_388b22eb70db') },
          ]}
          value={showAverage ? 'average' : 'absolute'}
        />
      </div>
      <div
        className={`statistics-kpi-grid kpi-overview ${selectedClosureState === 'closed' ? 'statistics-kpi-grid--with-closure' : ''}`}
        data-pdf-section
      >
        <OverviewCard
          icon={CalendarDays}
          weeks={weeks}
          variant="activities"
          metric="activities"
          value={
            showAverage
              ? averageActivitiesPerWeek.toLocaleString(getCurrentIntlLocale(), {
                  maximumFractionDigits: 1,
                })
              : formatNumber(summary?.totalActivities)
          }
          label={showAverage ? autoT('ui_a5ae4475a508') : autoT('ui_b6bf5f1a2033')}
        />
        <OverviewCard
          icon={UsersRound}
          weeks={weeks}
          variant="participants"
          metric={showAverage ? 'averageParticipants' : 'participants'}
          value={
            showAverage
              ? summary?.averageParticipants?.toLocaleString(getCurrentIntlLocale(), { maximumFractionDigits: 1 })
              : formatNumber(summary?.totalParticipants)
          }
          label={showAverage ? autoT('ui_ce999918d5c2') : t('workflow.attendances')}
        />
        <OverviewCard
          icon={Gauge}
          weeks={weeks}
          variant="participants-per-hour"
          metric="perHour"
          value={totalParticipantsPerHour.toLocaleString(getCurrentIntlLocale(), {
            maximumFractionDigits: 1,
          })}
          label={showAverage ? autoT('ui_86f83c37babf') : autoT('ui_bb662b9cd669')}
        />
        <OverviewCard
          icon={Clock3}
          weeks={weeks}
          variant="hours"
          metric={showAverage ? 'averageHours' : 'hours'}
          value={
            showAverage
              ? averageHoursPerActivity.toLocaleString(getCurrentIntlLocale(), {
                  maximumFractionDigits: 1,
                })
              : summary?.totalHours?.toLocaleString(getCurrentIntlLocale())
          }
          label={showAverage ? autoT('ui_ddd5d008e490') : autoT('ui_02f31c07bda8')}
        />
        {selectedClosureState === 'closed' && (
          <OverviewCard
            icon={CalendarOff}
            variant="closure"
            value={formatNumber(summary?.closureDaysCount ?? 0)}
            label={autoT('ui_13c97516c9d9')}
          />
        )}
      </div>
    </>
  );
}

function OverviewCard({ icon: Icon, variant, label, value, weeks, metric }: {
  icon: LucideIcon;
  variant: string;
  label: string;
  value?: string;
  weeks?: ReturnType<typeof kpiWeeks>;
  metric?: ComponentProps<typeof KpiTrend>['metric'];
}) {
  return (
    <div className={`kpi-overview-card kpi-overview-card--${variant}`}>
      <p className="kpi-overview-label"><span><Icon aria-hidden="true" /></span>{label}</p>
      <div className="kpi-overview-row">
        <p className="statistics-kpi-card-value">{value}</p>
        {weeks && metric && <KpiTrend weeks={weeks} label={label} metric={metric} />}
      </div>
    </div>
  );
}

export function KpiCard({
  variant,
  value,
  label,
}: {
  variant: string;
  value?: string;
  label: string;
}) {
  return (
    <div className={`statistics-kpi-card statistics-kpi-card--${variant}`}>
      <div className="statistics-kpi-card-content">
        <p className="statistics-kpi-card-value">{value}</p>
        <p className="statistics-kpi-card-label">{label}</p>
      </div>
    </div>
  );
}
