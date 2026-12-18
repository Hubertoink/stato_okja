import { forwardRef, useImperativeHandle, useState } from 'react';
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
  type FeatureRows,
} from './export/visitorFeatureExport';

const palette = ['var(--viridian)', '#5270c4', '#b86b25', '#9865b6', '#198292', '#bd526e'];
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
  { params: StatisticsOverviewParams; selection: ReturnType<typeof useVisitorFeatureFilter> }
>(function VisitorFeatureStatistics({ params, selection }, ref) {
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
  return (
    <section className="modern-card space-y-5 p-4 md:p-6">
      <h3 className="text-xl font-semibold text-viridian break-words">{feature.name}</h3>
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
      <p className="text-sm text-[var(--text-secondary)]">
        Nur durchgeführte Aktivitäten im gewählten Zeitraum. Anteile beziehen sich auf Teilnahmen
        bei Aktivitäten, für die das Merkmal erhoben wurde. Prüfe vor dem Teilen, ob kleine Gruppen
        erkennbar sind.
      </p>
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
          <p>Keine passenden Aktivitäten für diese Auswahl.</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                [
                  'Aktivitäten mit Erhebung',
                  number(total.recordedActivities) + ' von ' + number(total.activities),
                ],
                ['Erfasste Teilnahmen', number(total.recorded)],
                ['Nicht erhobene Teilnahmen', number(total.total - total.recorded)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-[var(--surface-2)] p-4">
                  <div className="text-sm text-[var(--text-secondary)]">{label}</div>
                  <strong className="text-xl tabular-nums">{value}</strong>
                </div>
              ))}
            </div>
            {total.recordedActivities ? (
              <FeatureCharts rows={rows} />
            ) : (
              <p>Dieses Merkmal wurde im gewählten Zeitraum nicht erhoben.</p>
            )}
          </>
        ))}
    </section>
  );
});

function FeatureDistribution({ total }: { total: FeatureRows[number] }) {
  const { items, recorded } = total;
  if (!recorded) return <p>Keine erfassten Teilnahmen im gewählten Zeitraum.</p>;
  const single = items.length === 1;
  const segments = items.map((item) => ({ ...item, color: palette[item.index % palette.length] }));
  if (single) {
    const rest = recorded - items[0].value;
    segments.push({
      index: -1,
      label: 'Übrige erfasste Teilnahmen',
      value: rest,
      percent: Math.round((rest * 1000) / recorded) / 10,
      color: 'var(--surface-3)',
    });
  }
  let end = 0;
  const stops = segments.map(({ value, color }) => {
    const start = end;
    end += (value * 100) / recorded;
    return color + ' ' + start + '% ' + end + '%';
  });
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-10">
      <div
        aria-hidden="true"
        className="grid h-40 w-40 shrink-0 place-items-center rounded-full"
        style={{ background: 'conic-gradient(' + stops.join(', ') + ')' }}
      >
        <div className="grid h-28 w-28 place-content-center rounded-full bg-[var(--surface-1)] text-center">
          <strong className="text-xl tabular-nums">
            {single ? number(items[0].percent!) + ' %' : number(recorded)}
          </strong>
          <span className="text-xs text-[var(--text-secondary)]">
            {single ? number(items[0].value) + ' von ' + number(recorded) : 'erfasst'}
          </span>
        </div>
      </div>
      <ul aria-label="Anteile an erfassten Teilnahmen" className="w-full max-w-lg space-y-3">
        {segments.map((item) => (
          <li key={item.index} className="flex items-center gap-2 text-sm">
            <span
              aria-hidden="true"
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="min-w-0 flex-1 break-words">{item.label}</span>
            <strong className="whitespace-nowrap tabular-nums">
              {number(item.value)} · {number(item.percent!)} %
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FeatureCharts({ rows }: { rows: FeatureRows }) {
  const [total, ...months] = rows;
  const max = Math.max(
    1,
    ...months.map((row) => row.items.reduce((sum, item) => sum + item.value, 0)),
  );
  return (
    <>
      <h4 className="font-semibold">Verteilung im Zeitraum</h4>
      {total.items.length <= palette.length ? (
        <FeatureDistribution total={total} />
      ) : (
        <div className="space-y-4">
          {total.items.map((item) => (
            <div key={item.index}>
              <div className="mb-1 flex justify-between gap-3 text-sm">
                <span className="break-words">{item.label}</span>
                <strong className="whitespace-nowrap tabular-nums">
                  {number(item.value)} · {item.percent === null ? '–' : number(item.percent) + ' %'}
                </strong>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-[var(--surface-3)]">
                <div
                  className="h-full rounded-full"
                  style={{
                    backgroundColor: palette[item.index % palette.length],
                    width: (item.percent ?? 0) + '%',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
      {months.length > 1 && (
        <>
          <h4 className="font-semibold">Teilnahmen nach Monat</h4>
          <div className="space-y-3">
            {months.map((row) => (
              <div key={row.month} className="flex items-center gap-3 text-sm tabular-nums">
                <span>{row.label}</span>
                {row.recordedActivities > 0 ? (
                  <>
                    <div className="flex h-5 flex-1 overflow-hidden rounded-md bg-[var(--surface-2)]">
                      {row.items.map((item) => (
                        <div
                          key={item.index}
                          title={item.label + ' · ' + number(item.value)}
                          style={{
                            width: (item.value * 100) / max + '%',
                            backgroundColor: palette[item.index % palette.length],
                          }}
                        />
                      ))}
                    </div>
                    <span className="min-w-10 text-right">
                      {number(row.items.reduce((sum, item) => sum + item.value, 0))}
                    </span>
                  </>
                ) : (
                  <span className="text-[var(--text-secondary)]">Nicht erhoben</span>
                )}
              </div>
            ))}
          </div>
          <details>
            <summary className="cursor-pointer text-sm font-medium text-viridian">
              Monatswerte als Tabelle
            </summary>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-right text-sm tabular-nums">
                <thead>
                  <tr>
                    <th className="text-left">Monat</th>
                    <th>Erfasst</th>
                    <th>Nicht erhoben</th>
                    {total.items.map((item) => (
                      <th className="px-2" key={item.index}>
                        {item.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {months.map((row) => (
                    <tr key={row.month} className="border-t border-[var(--border-subtle)]">
                      <th className="py-2 text-left">{row.label}</th>
                      <td>{row.recorded}</td>
                      <td>{row.total - row.recorded}</td>
                      {row.items.map((item) => (
                        <td className="px-2" key={item.index}>
                          {row.recordedActivities ? item.value : '–'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </>
  );
}
