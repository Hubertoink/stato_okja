import { useId, useState, type PointerEvent } from 'react';
import { formatNumber, getCurrentIntlLocale } from '@/i18n/formatters';
import type { KpiWeek } from './kpiWeeks';

export function weekRange(first: KpiWeek, last = first) {
  const dates = new Intl.DateTimeFormat(getCurrentIntlLocale(), { dateStyle: 'short', timeZone: 'UTC' });
  return dates.formatRange(new Date(first.since), new Date(last.until));
}

export function KpiTrend({ label, weeks, metric }: {
  label: string;
  weeks: KpiWeek[];
  metric: Exclude<keyof KpiWeek, 'since' | 'until'>;
}) {
  const gradient = useId();
  const [selected, setSelected] = useState<number | null>(null);
  const values = weeks.map(week => week[metric]);
  const last = values.length - 1;
  if (last < 0 || values.every(value => value === null)) return null;

  const bars = metric === 'activities' || metric === 'hours' || metric === 'averageHours';
  const recorded = values.filter((value): value is number => value !== null);
  const max = Math.max(...recorded);
  const min = bars ? 0 : Math.min(...recorded) * 0.8;
  const x = (i: number) => (i + 0.5) * 160 / values.length;
  const y = (value: number) => 50 - 44 * (value - min) / (max - min || 1);
  const index = Math.min(selected ?? last, last);
  const value = values[index];
  const text = weekRange(weeks[index]) + ' · ' + (value === null ? '–' : formatNumber(value, { maximumFractionDigits: 1 }));

  function selectAtPointer(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const i = Math.floor((event.clientX - rect.left) / rect.width * weeks.length);
    setSelected(Math.max(0, Math.min(last, i)));
  }

  return (
    <div
      className="kpi-trend"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={weeks.length}
      aria-valuenow={index + 1}
      aria-valuetext={text}
      onFocus={() => setSelected(current => current ?? last)}
      onBlur={() => setSelected(null)}
      onPointerLeave={event => { if (event.pointerType !== 'touch') setSelected(null); }}
      onPointerMove={selectAtPointer}
      onPointerDown={selectAtPointer}
      onKeyDown={event => {
        const positions: Record<string, number> = {
          ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1,
          Home: 0, End: last,
        };
        if (event.key === 'Escape') setSelected(null);
        if (Object.hasOwn(positions, event.key)) {
          event.preventDefault();
          setSelected(Math.max(0, Math.min(last, positions[event.key])));
        }
      }}
    >
      <svg viewBox="0 0 160 54" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".23" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {selected !== null && <path d={`M${x(index)} 0V54`} stroke="currentColor" strokeDasharray="3 3" opacity=".55" />}
        {values.map((n, i) => {
          if (n === null) return null;
          const cx = x(i);
          const cy = y(n);
          if (bars) {
            return <rect key={i} x={cx - 5} y={cy} width="10" height={50 - cy} rx="3"
              fill="currentColor" opacity={i === index ? 1 : 0.28 + 0.55 * n / (max || 1)} />;
          }
          // Break the line where a rate has no denominator.
          const prev = values[i - 1];
          const mid = (x(i - 1) + cx) / 2;
          const line = prev == null ? null : `M${x(i - 1)} ${y(prev)} C${mid} ${y(prev)} ${mid} ${cy} ${cx} ${cy}`;
          return (
            <g key={i}>
              {line && <>
                <path d={`${line} V54 H${x(i - 1)} Z`} fill={`url(#${gradient})`} />
                <path d={line} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
              </>}
              {(i === index || (prev == null && values[i + 1] == null)) &&
                <circle cx={cx} cy={cy} r="4" fill="currentColor" stroke="var(--surface-1)" strokeWidth="1.5" />}
            </g>
          );
        })}
      </svg>
      {selected !== null && (
        <span className="statistics-chart-tooltip" aria-hidden="true" data-html2canvas-ignore>
          {text}
        </span>
      )}
    </div>
  );
}
