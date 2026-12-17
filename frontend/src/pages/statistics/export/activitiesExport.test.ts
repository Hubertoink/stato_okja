import { formatActivityDateGerman } from '@/lib/activityDate';
import { describe, expect, it } from 'vitest';
import type { Activity } from '@/lib/activities';
import {
  getActivityDurationMinutes,
  getActivityParticipantTotal,
  serializeActivitiesAsCsv,
  toActivityExportRows,
} from './activitiesExport';

describe('activitiesExport helpers', () => {
  it('uses recorded totals and derives a duration from start and end time', () => {
    const activity = {
      date: '2026-08-14',
      type: 'event',
      title: 'Sommerfest',
      startTime: '13:30',
      endTime: '15:00',
      countTotal: 24,
      countMale: 8,
      countFemale: 13,
      countDiverse: 3,
      project: { title: 'Jugendtreff' },
    } as Activity;

    expect(getActivityParticipantTotal(activity)).toBe(24);
    expect(getActivityDurationMinutes(activity)).toBe(90);
    expect(
      toActivityExportRows([activity], (type) => (type === 'event' ? 'Veranstaltung' : '')),
    ).toEqual([
      {
        date: '14.08.2026',
        type: 'Veranstaltung',
        title: 'Sommerfest',
        project: 'Jugendtreff',
        total: 24,
        male: 8,
        female: 13,
        diverse: 3,
        duration: 90,
      },
    ]);
  });

  it('falls back to gender counts and keeps malformed dates unchanged', () => {
    const activity = { countMale: 2, countFemale: 3, countDiverse: 1 } as Activity;

    expect(getActivityParticipantTotal(activity)).toBe(6);
    expect(
      getActivityDurationMinutes({ ...activity, startTime: '17:00', endTime: '16:00' }),
    ).toBeUndefined();
    expect(formatActivityDateGerman('2026')).toBe('2026');
  });

  it('creates an Excel-friendly, semicolon-separated CSV without formula injection', () => {
    const activity = {
      id: 'activity-csv-1',
      date: '2026-08-14',
      type: 'event',
      title: '=SUM(A1:A2)',
      project: { title: 'Jugendtreff; Nord' },
    } as Activity;

    expect(serializeActivitiesAsCsv([activity], () => 'Veranstaltung')).toContain(
      `"14.08.2026";"Veranstaltung";"'=SUM(A1:A2)";"Jugendtreff; Nord"`,
    );
  });
});

it('includes individual minutes, automatic fallback and all statuses in team CSV', () => {
  const activities = ['completed', 'planned', 'cancelled'].map((executionStatus, index) => ({
    id: String(index), durationMinutes: 120, executionStatus,
    staffTimes: index === 0 ? [{ staffId: 'anna', minutes: 45 }, { staffId: 'max', minutes: 10 }] : [],
  } as Activity));
  const csv = serializeActivitiesAsCsv(activities, () => 'Veranstaltung', 'anna');
  expect(csv).toContain('"Einsatzzeit (min)";"Status"');
  expect(csv).toContain('"120";"45";"Durchgeführt"');
  expect(csv).toContain('"120";"120";"Geplant"');
  expect(csv).toContain('"120";"120";"Ausgefallen"');
  expect(serializeActivitiesAsCsv(activities, () => 'Veranstaltung')).not.toContain('Einsatzzeit');
});

it('exports one row with both names for a shared activity in the whole team', () => {
  const shared = {
    date: '2026-01-31', executionStatus: 'completed', durationMinutes: 120,
    staff: [{ id: 'anna', name: 'Anna' }, { id: 'max', name: 'Max' }],
  } as Activity;
  const rows = serializeActivitiesAsCsv([shared], () => 'Veranstaltung', '').split('\r\n');
  expect(rows).toHaveLength(2);
  expect(rows[0]).toContain('"Team-Mitglieder";"Status"');
  expect(rows[1]).toContain('"31.01.2026";"Veranstaltung"');
  expect(rows[1]).toContain('"120";"Anna, Max";"Durchgeführt"');
});
