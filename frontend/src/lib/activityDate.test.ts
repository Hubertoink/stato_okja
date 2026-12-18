import { expect, it } from 'vitest';
import { formatActivityDateGerman, formatExportDate, formatExportTimestamp } from './activityDate';

it('keeps date-only values independent of timezone and pads dates in exported timestamps', () => {
  expect(formatActivityDateGerman('2026-03-01')).toBe('01.03.2026');
  expect(formatActivityDateGerman('2026-03-01T23:59:00Z')).toBe('01.03.2026');
  expect(formatActivityDateGerman(undefined)).toBe('');
  expect(formatExportDate(new Date(2026, 1, 1, 0, 15).toISOString())).toBe('01.02.2026');
  expect(formatExportDate(new Date(2026, 6, 1, 0, 15).toISOString())).toBe('01.07.2026');
  expect(formatExportTimestamp(new Date(2026, 2, 1, 13, 5, 6))).toBe('01.03.2026, 13:05:06');
});
