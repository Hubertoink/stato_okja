import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { kpiWeeks } from './kpiWeeks';
import { KpiTrend } from './KpiTrend';

const day = (date: string, activityCount: number, totalParticipants: number, totalDurationMinutes?: number) =>
  ({ date, activityCount, totalParticipants, totalDurationMinutes });

it('uses Monday weeks across years, clipped to the filter, with weighted rates', () => {
  const weeks = kpiWeeks([
    day('2025-12-31', 1, 4, 60),
    day('2026-01-04', 2, 20, 180),
    day('2026-01-05', 1, 3, 0),
  ], '2025-12-30', '2026-01-07');
  expect(weeks).toHaveLength(2);
  expect(weeks[0]).toEqual({
    since: '2025-12-30', until: '2026-01-04', activities: 3, participants: 24,
    hours: 4, averageHours: 4 / 3, averageParticipants: 8, perHour: 6,
  });
  expect(weeks[1]).toMatchObject({ since: '2026-01-05', until: '2026-01-07', hours: 0, perHour: null });
});

it('limits the preview to eight weeks ending with the last result, including empty weeks and DST', () => {
  const weeks = kpiWeeks([day('2026-01-04', 1, 9, 60), day('2026-04-02', 2, 7)], '2026-01-01', '2026-12-31');
  expect(weeks).toHaveLength(8);
  expect(weeks[6]).toMatchObject({
    since: '2026-03-23', until: '2026-03-29', activities: 0, participants: 0,
    averageHours: null, averageParticipants: null, perHour: null,
  });
  expect(weeks[7]).toMatchObject({ hours: null, perHour: null, averageParticipants: 3.5 });
  expect(kpiWeeks([])).toEqual([]);
});

it('supports keyboard navigation, empty rates and dismissing the tooltip', () => {
  const weeks = kpiWeeks([day('2026-01-05', 1, 10, 60), day('2026-01-19', 1, 8, 120)]);
  render(<KpiTrend label="Stundenschnitt" metric="perHour" weeks={weeks} />);
  const chart = screen.getByRole('slider', { name: 'Stundenschnitt' });
  fireEvent.focus(chart);
  expect(chart).toHaveAttribute('aria-valuetext', expect.stringMatching(/ · 4$/));
  fireEvent.keyDown(chart, { key: 'ArrowLeft' });
  expect(chart).toHaveTextContent(/ · –$/);
  fireEvent.keyDown(chart, { key: 'Home' });
  expect(chart).toHaveTextContent(/ · 10$/);
  fireEvent.keyDown(chart, { key: 'Escape' });
  expect(chart).toHaveTextContent('');
});
