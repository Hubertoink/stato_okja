import { featureLabels, featureValues, type VisitorFeature } from '@/lib/visitorFeatures';
import { formatActivityDateGerman } from '@/lib/activityDate';

export type VisitorPeriod = {
  month: string;
  activities: number;
  recordedActivities: number;
  total: number;
  recorded: number;
  counts: number[];
};
export type VisitorSeries = {
  total: VisitorPeriod;
  months: VisitorPeriod[];
  days?: Array<{ date: string; recorded: number; counts: number[] }>;
};

export function featureSeriesRows(feature: VisitorFeature, data: VisitorSeries, answer: string) {
  const labels = featureLabels(feature);
  return [data.total, ...data.months].map((period) => {
    const values = featureValues(feature, period.counts, period.recorded);
    const items = labels
      .map((label, index) => ({
        label,
        index,
        value: values[index],
        percent: period.recorded ? Math.round((values[index] * 1000) / period.recorded) / 10 : null,
      }))
      .filter((item) => answer === '' || String(item.index) === answer);
    return {
      ...period,
      items,
      label: period.month ? period.month.split('-').reverse().join('.') : 'Gesamt',
    };
  });
}
export type FeatureRows = ReturnType<typeof featureSeriesRows>;

export function featureExportMatrix(
  feature: VisitorFeature,
  rows: FeatureRows,
  from?: string,
  to?: string,
) {
  return [
    [
      'Merkmal',
      'Von',
      'Bis',
      'Monat',
      'Aktivitäten',
      'Davon erhoben',
      'Teilnahmen',
      'Erfasste Teilnahmen',
      'Nicht erhoben',
      ...rows[0].items.flatMap((item) => [item.label, item.label + ' (%)']),
    ],
    ...rows.map((row) => [
      feature.name,
      formatActivityDateGerman(from),
      formatActivityDateGerman(to),
      row.label,
      row.activities,
      row.recordedActivities,
      row.total,
      row.recorded,
      row.total - row.recorded,
      ...row.items.flatMap((item) => [
        row.recordedActivities ? item.value : '',
        item.percent ?? '',
      ]),
    ]),
  ];
}

export async function exportFeatureMatrix(matrix: (string | number)[][], format: 'xlsx' | 'csv') {
  const filename = 'Stato-Besuchermerkmale.' + format;
  if (format === 'xlsx') {
    const { utils, writeFile } = await import('xlsx-js-style');
    const book = utils.book_new();
    const sheet = utils.aoa_to_sheet(matrix);
    sheet['!cols'] = matrix[0].map((label) => ({
      wch: Math.min(42, Math.max(16, String(label).length + 3)),
    }));
    utils.book_append_sheet(book, sheet, 'Besuchermerkmale');
    writeFile(book, filename);
    return;
  }
  const csv = matrix
    .map((row) =>
      row
        .map((cell) => {
          const text = typeof cell === 'number' ? String(cell).replace('.', ',') : cell;
          const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text;
          return '"' + safe.replace(/"/g, '""') + '"';
        })
        .join(';'),
    )
    .join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
