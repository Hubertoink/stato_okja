import { KpiCard } from './StatisticsKpis';
import { featureMetric } from './featureMetric';
import { StatisticsEmptyState } from './StatisticsEmptyState';
import { type ReactNode, forwardRef, useImperativeHandle, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { FileDown } from 'lucide-react';
import { api } from '@/lib/api';
import { useOrgScopedQueryState } from '@/lib/orgScope';
import { featureLabels, useVisitorFeatures } from '@/lib/visitorFeatures';
import { Button } from '@/components/ui/Button';
import Modal from '@/components/Modal';
import { StatisticsFilterChips } from './StatisticsFilterChips';
import { FieldError } from '@/components/ui/Field';
import type { StatisticsOverviewParams } from './types';
import {
  exportFeatureMatrix,
  featureExportMatrix,
  featureSeriesRows,
  type VisitorSeries,
} from './export/visitorFeatureExport';

const palette = [
  '#2563eb',
  '#f59e0b',
  '#10b981',
  '#ef4444',
  '#8b5cf6',
  '#0891b2',
  '#ec4899',
  '#84cc16',
];
const number = (value: number) => value.toLocaleString('de-DE');
export type VisitorFeatureHandle = { export: () => void };

export function useVisitorFeatureFilter(enabled: boolean, scopeKey: string) {
  const definitions = useVisitorFeatures(enabled);
  const [selected, setSelected] = useState<{ scopeKey: string; id: string; answer: string }>();
  const options = definitions.data ?? [];
  const current = selected?.scopeKey === scopeKey ? selected : undefined;
  const feature =
    options.find((item) => item.id === current?.id) ??
    options.find((item) => item.active) ??
    options[0];
  const filter = current && feature?.id === current.id ? current.answer : '';
  const chips = feature && (
    <>
      <StatisticsFilterChips
        label="Besuchermerkmale"
        options={options.map((item) => [
          item.id,
          item.name +
            (item.isInherited && item.sourceOrgName ? ' · ' + item.sourceOrgName : '') +
            (item.active ? '' : ' (archiviert)'),
        ])}
        selectedId={feature.id}
        onChange={(id) => {
          if (id !== feature.id) setSelected({ scopeKey, id, answer: '' });
        }}
      />
      {feature.kind !== 'count' && (
        <StatisticsFilterChips
          key={feature.id}
          label="Antworten"
          allLabel="Alle Antworten"
          options={featureLabels(feature).map((label, index) => [String(index), label])}
          selectedId={filter}
          onChange={(answer) => setSelected({ scopeKey, id: feature.id, answer })}
        />
      )}
    </>
  );
  return { feature, filter, definitions, chips };
}

export const VisitorFeatureStatistics = forwardRef<
  VisitorFeatureHandle,
  {
    params: StatisticsOverviewParams;
    selection: ReturnType<typeof useVisitorFeatureFilter>;
    renderRing: (
      id: string,
      title: string,
      data: Array<{ name: string; value: number; color: string }>,
      valueLabel: string,
    ) => ReactNode;
    renderTrend: (
      days: Array<{ date: string; totalParticipants: number }>,
      label: string,
    ) => ReactNode;
    children: ReactNode;
  }
>(function VisitorFeatureStatistics({ params, selection, renderRing, renderTrend, children }, ref) {
  const { scopeKey, ready } = useOrgScopedQueryState();
  const { definitions, feature, filter } = selection;
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const queryParams = {
    featureId: feature?.id,
    from: params.from,
    to: params.to,
    projectId: params.projectId,
    type: params.type,
    weekdays: params.weekdays?.join(','),
    closureState: params.closureState,
  };
  const stats = useQuery({
    queryKey: ['stats:visitor-features', scopeKey, queryParams],
    enabled: ready && !!feature,
    queryFn: async ({ signal }) =>
      (await api.get<VisitorSeries>('/stats/visitor-features', { signal, params: queryParams }))
        .data,
  });
  const rows = feature && stats.data ? featureSeriesRows(feature, stats.data, filter) : [];
  const total = rows[0];
  async function download(format: 'csv' | 'xlsx') {
    if (saving) return;
    if (!feature || !total?.activities) {
      setError('Für diese Auswahl liegen keine Aktivitäten zum Export vor.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await exportFeatureMatrix(featureExportMatrix(feature, rows, params.from, params.to), format);
      setExportOpen(false);
    } catch {
      setError('Export fehlgeschlagen. Bitte erneut versuchen.');
    } finally {
      setSaving(false);
    }
  }
  useImperativeHandle(ref, () => ({
    export: () => {
      setError('');
      setExportOpen(true);
    },
  }));
  if (definitions.isPending) return <p role="status">Besuchermerkmale werden geladen …</p>;
  if (definitions.isError)
    return (
      <FieldError>
        Besuchermerkmale konnten nicht geladen werden.{' '}
        <Button variant="ghost" onClick={() => void definitions.refetch()}>
          Erneut versuchen
        </Button>
      </FieldError>
    );
  if (!feature)
    return (
      <section className="modern-card p-6">
        <h3 className="font-semibold">Noch keine Besuchermerkmale</h3>
        <p className="mt-2">
          Administratoren und Editoren können unter{' '}
          <Link className="underline" to="/master-data?tab=visitorFeatures">
            Stammdaten
          </Link>{' '}
          eigene Merkmale anlegen.
        </p>
      </section>
    );
  const metric = featureMetric(feature, filter);
  const distribution =
    total?.items.map((item) => ({
      name: item.label,
      value: item.value,
      color: palette[item.index % palette.length],
    })) ?? [];
  if (total && distribution.length === 1) {
    distribution.push({
      name: 'Übrige erfasste Teilnahmen',
      value: total.recorded - distribution[0].value,
      color: '#94a3b8',
    });
  }
  const days =
    stats.data?.days?.map((day) => ({
      date: day.date,
      totalParticipants: metric.value(day.counts, day.recorded),
    })) ?? [];
  return (
    <section aria-label={feature.name} className="space-y-6 [overflow-wrap:anywhere]">
      <Modal
        open={exportOpen}
        title="Besuchermerkmale exportieren"
        maxWidth="sm"
        onClose={() => setExportOpen(false)}
      >
        <p className="mb-4 break-words">
          {feature.name}
          {filter && ' · ' + featureLabels(feature)[Number(filter)]}
        </p>
        <p className="mb-4 text-sm text-[var(--text-secondary)]">
          Prüfe vor dem Teilen, ob kleine Gruppen erkennbar sind.
        </p>
        {stats.isPending && <p role="status">Auswertung wird geladen …</p>}
        {stats.isError && <FieldError>Auswertung konnte nicht geladen werden.</FieldError>}
        {total && !total.activities && <p>Keine passenden Aktivitäten für diese Auswahl.</p>}
        {error && <FieldError>{error}</FieldError>}
        <div className="flex gap-2">
          {(['csv', 'xlsx'] as const).map((format) => (
            <Button
              key={format}
              size="sm"
              variant="secondary"
              disabled={saving || !total?.activities}
              onClick={() => void download(format)}
            >
              <FileDown />
              {format === 'csv' ? 'CSV' : 'Excel'}
            </Button>
          ))}
        </div>
      </Modal>
      {stats.isPending && <p role="status">Auswertung wird geladen …</p>}
      {stats.isError && (
        <FieldError>
          Auswertung konnte nicht geladen werden.{' '}
          <Button variant="ghost" onClick={() => void stats.refetch()}>
            Erneut versuchen
          </Button>
        </FieldError>
      )}
      {total &&
        (!total.activities ? (
          <StatisticsEmptyState />
        ) : (
          <>
            <div className="statistics-kpi-grid">
              <KpiCard
                variant="activities"
                label="Aktivitäten mit Erhebung"
                value={number(total.recordedActivities)}
              />
              <KpiCard
                variant="participants"
                label="Erfasste Teilnahmen"
                value={number(total.recorded)}
              />
              <KpiCard
                variant="participants"
                label="Nicht erhobene Teilnahmen"
                value={number(total.total - total.recorded)}
              />
              <KpiCard
                variant="participants"
                label={metric.label}
                value={
                  total.recordedActivities
                    ? number(metric.value(total.counts, total.recorded))
                    : '–'
                }
              />
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {total.recorded > 0 ? (
                renderRing('feature-distribution', feature.name, distribution, 'Teilnahmen')
              ) : (
                <div className="modern-card p-6">
                  {total.recordedActivities
                    ? 'Keine erfassten Teilnahmen im gewählten Zeitraum.'
                    : 'Dieses Merkmal wurde im gewählten Zeitraum nicht erhoben.'}
                </div>
              )}
              {renderRing(
                'feature-coverage',
                'Erhebung nach Aktivitäten',
                [
                  { name: 'Mit Erhebung', value: total.recordedActivities, color: '#10b981' },
                  {
                    name: 'Ohne Erhebung',
                    value: total.activities - total.recordedActivities,
                    color: '#94a3b8',
                  },
                ],
                'Aktivitäten',
              )}
              {days.length > 0 && renderTrend(days, metric.label)}
            </div>
            {children}
          </>
        ))}
    </section>
  );
});
