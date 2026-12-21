import type { StatsOverviewResponse } from './types';

const dayMs = 86_400_000;
const weekMs = 7 * dayMs;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

// The overview returns filtered calendar days, ordered by date. Anchor the
// preview to the last activity, even when the selected year extends into the future.
export function kpiWeeks(
  days: StatsOverviewResponse['participantsTimeseries'],
  from?: string,
  to?: string,
) {
  if (!days.length) return [];
  const first = Date.parse(from || days[0].date);
  const last = Date.parse(days[days.length - 1].date);
  const monday = last - ((new Date(last).getUTCDay() + 6) % 7) * dayMs;
  const end = Math.min(monday + 6 * dayMs, to ? Date.parse(to) : last);
  if (!Number.isFinite(first + end) || first > end) return [];

  const weeks = [];
  let i = days.length - 1;
  for (let start = monday; start + 6 * dayMs >= first && weeks.length < 8; start -= weekMs) {
    const since = iso(Math.max(first, start));
    const until = iso(Math.min(end, start + 6 * dayMs));
    let activities = 0;
    let participants = 0;
    let minutes = 0;
    let hasDuration = true;
    while (i >= 0 && days[i].date >= since) {
      const row = days[i--];
      if (row.date > until) continue;
      activities += row.activityCount;
      participants += row.totalParticipants;
      if (row.totalDurationMinutes == null) hasDuration = false;
      minutes += row.totalDurationMinutes ?? 0;
    }
    const hours = hasDuration ? minutes / 60 : null;
    weeks.push({
      since, until, activities, participants, hours,
      perHour: hours ? participants / hours : null,
      averageParticipants: activities ? participants / activities : null,
      averageHours: activities && hours !== null ? hours / activities : null,
    });
  }
  return weeks.reverse();
}

export type KpiWeek = ReturnType<typeof kpiWeeks>[number];
