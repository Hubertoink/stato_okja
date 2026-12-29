import type { KeyboardEvent } from 'react';
import QuickTallyButton from '@/components/QuickTally/QuickTallyButton';

interface ActivityCohortCountFieldProps {
  mode: 'input' | 'tap';
  value: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  placeholder: string;
  cohortId?: string;
  gender?: string;
  max?: number;
  empty?: boolean;
  onClear?: () => void;
  describedBy?: string;
  changed?: boolean;
  disabled?: boolean;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
}

export default function ActivityCohortCountField({
  mode,
  value,
  onChange,
  ariaLabel,
  placeholder,
  cohortId,
  gender,
  max,
  empty = false,
  onClear,
  describedBy,
  changed = false,
  disabled = false,
  onKeyDown,
}: ActivityCohortCountFieldProps) {
  if (mode === 'tap') {
    return (
      <QuickTallyButton
        disabled={disabled}
        value={value}
        max={max}
        empty={empty}
        describedBy={describedBy}
        onChange={onChange}
        label={ariaLabel}
        className={`activity-cohort-count--tap ${value ? 'activity-cohort-count--filled' : ''} h-12 w-full min-w-0 min-h-[3rem] rounded-md border border-gray-300 px-1.5 py-1 text-gray-900 hover:border-gray-400 hover:bg-gray-50 active:border-viridian md:h-11 md:min-h-[2.75rem] md:rounded-md md:px-1.5 ${
          changed ? 'activity-cohort-count--changed' : ''
        }`}
        valueClassName="text-lg md:text-lg"
      />
    );
  }

  return (
    <input
      disabled={disabled}
      type="number"
      inputMode="numeric"
      pattern="[0-9]*"
      min={0}
      max={max}
      aria-describedby={describedBy}
      aria-invalid={(max !== undefined && value > max) || undefined}
      value={!empty && (value || onClear) ? String(value) : ''}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => {
        if (!event.target.value && onClear) return onClear();
        const next = Number(event.target.value || 0);
        if (max === undefined) return onChange(next);
        if (Number.isSafeInteger(next) && next >= 0) onChange(Math.min(next, max));
      }}
      onKeyDown={onKeyDown}
      data-cohort-id={cohortId}
      data-gender={gender}
      enterKeyHint="next"
      className={`h-12 w-full rounded-md border px-1.5 py-1 text-center text-base tabular-nums md:h-11 md:rounded-md md:px-1.5 md:text-base ${
        changed ? 'activity-cohort-count--changed' : ''
      }`}
      placeholder={placeholder}
      aria-label={ariaLabel}
    />
  );
}
