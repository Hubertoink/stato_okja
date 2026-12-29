import { useState, type Dispatch, type Ref, type SetStateAction } from 'react';
import {
  Boxes,
  CalendarDays,
  Check,
  ChevronRight,
  CircleCheck,
  Clock,
  Folder,
  Hand,
  Keyboard,
  MapPin,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, IconButton } from '@/components/ui/Button';
import { FieldError, Input } from '@/components/ui/Field';
import { MobileChoice } from '@/components/MobileEditorFields';
import SingleLineTextField from '@/components/SingleLineTextField';
import ProtectedImage from '@/components/ProtectedImage';
import ActivityExecutionStatusControl from '@/components/ActivityExecutionStatusControl';
import { TimeRangeFields, type useTimeRangeFields } from '@/components/TimeRangeFields';
import type { Category } from '@/lib/taxonomy';
import type { ActivityCategoryMode } from '@/lib/activityCategories';
import type { Location } from '@/lib/locations';
import type { Project } from '@/lib/projects';
import {
  changeActivityDate,
  getProjectCategoryIds,
  setActivityCohortCount,
  type GenderKey,
  type ActivityFormState,
} from './activityEditorShared';

type FormProps = {
  form: ActivityFormState;
  setForm: Dispatch<SetStateAction<ActivityFormState>>;
};

export function ActivityHeading({ form, setForm, editing }: FormProps & { editing?: boolean }) {
  const { t } = useTranslation('common');
  const [original, setOriginal] = useState<string | null>(null);
  const placeholder = t(editing ? 'routes.editActivity' : 'mobileEditor.activityTitle');
  const title = form.title ?? '';
  const update = (value: string) => setForm((current) => ({ ...current, title: value }));
  if (original === null)
    return (
      <Button
        variant="ghost"
        className="me-title"
        title={t('mobileEditor.titleEdit')}
        onClick={() => setOriginal(title)}
      >
        <span className="truncate">{title.trim() || placeholder}</span>
        <Pencil aria-hidden="true" />
      </Button>
    );
  return (
    <span className="me-inline" data-inline-title>
      <SingleLineTextField
        autoFocus
        aria-label={t('mobileEditor.titleEdit')}
        placeholder={placeholder}
        value={title}
        onValueChange={update}
        onBlur={() => setOriginal(null)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            update(original);
            setOriginal(null);
          }
        }}
      />
      <IconButton
        size="icon-compact"
        aria-label={t('mobileEditor.done')}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOriginal(null)}
      >
        <Check />
      </IconButton>
    </span>
  );
}

export function ActivityBasics({
  form,
  setForm,
  project,
  timeRange,
  locations,
  categories,
  categoryMode,
  onCreate,
  onPick,
  errors,
  dateRef,
  projectRef,
  onDateChange,
}: FormProps & {
  project?: Project;
  timeRange: ReturnType<typeof useTimeRangeFields>;
  locations?: Location[];
  categories?: Category[];
  categoryMode: ActivityCategoryMode;
  onCreate?: () => void;
  onPick: () => void;
  errors?: { date?: string; project?: string };
  dateRef?: Ref<HTMLInputElement>;
  projectRef?: Ref<HTMLButtonElement>;
  onDateChange?: () => void;
}) {
  const { t } = useTranslation(['activities', 'common']);
  const patch = (change: Partial<ActivityFormState>) =>
    setForm((current) => ({ ...current, ...change }));
  return (
    <section className="me-card me-basics">
      <Button
        variant="ghost"
        className="me-row me-project"
        ref={projectRef}
        onClick={onPick}
        aria-invalid={!!errors?.project}
      >
        <span
          className="me-picture"
          style={{ backgroundColor: project?.color || 'var(--viridian)' }}
        >
          {project?.imageUrl ? (
            <ProtectedImage src={project.imageUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <Boxes size={22} />
          )}
        </span>
        <span className="min-w-0 flex-1 text-left">
          <small>{t('quickAdd.project')}</small>
          <strong className="block truncate">
            {project?.title || t('quickAdd.selectProject')}
          </strong>
        </span>
        <ChevronRight />
      </Button>
      {errors?.project && <FieldError>{errors.project}</FieldError>}
      <label className="me-row">
        <CalendarDays />
        {t('quickAdd.date')}
        <Input
          type="date"
          ref={dateRef}
          value={form.date?.slice(0, 10) ?? ''}
          invalid={!!errors?.date}
          onChange={(event) => {
            setForm(changeActivityDate(form, event.target.value));
            onDateChange?.();
          }}
        />
      </label>
      {errors?.date && <FieldError>{errors.date}</FieldError>}
      <div className="me-row me-time">
        <Clock />
        {t('common:mobileEditor.time')}
        <TimeRangeFields
          range={timeRange}
          onStartChange={(start) => patch({ start })}
          onEndChange={(end) => patch({ end })}
        />
      </div>
      <MobileChoice
        icon={MapPin}
        label={t('quickAdd.location')}
        items={locations}
        ids={form.locationId ? [form.locationId] : []}
        onChange={([locationId]) => patch({ locationId: locationId || '' })}
      />
      {project?.type !== 'open_door' && (
        <MobileChoice
          icon={Folder}
          label={t('common:mobileEditor.category')}
          items={categories}
          ids={form.categoryIds}
          multiple={categoryMode === 'multiple'}
          defaultId={getProjectCategoryIds(project)[0]}
          onChange={(categoryIds) => patch({ categoryIds })}
          onCreate={onCreate}
        />
      )}
      <div className="me-row">
        <CircleCheck />
        {t('common:mobileEditor.status')}
        <ActivityExecutionStatusControl
          value={form.executionStatus}
          date={form.date}
          onChange={(executionStatus) => patch({ executionStatus })}
        />
      </div>
    </section>
  );
}

type CountChange = Pick<ActivityFormState, 'cohortCounts' | 'recordedAttendance'> & {
  after: ActivityFormState['cohortCounts'];
};

export function useAttendanceChange({ form, setForm }: FormProps, mobile: boolean) {
  const [history, setHistory] = useState<CountChange[]>([]);
  // Clearing counts or loading another record breaks the undo chain.
  const current = history.at(-1)?.after === form.cohortCounts ? history : [];
  const previous = current.at(-1);
  function changeCount(id: string, gender: GenderKey, value: number) {
    const next = setActivityCohortCount(form, id, gender, value);
    if (next === form) return;
    if (mobile) {
      setHistory([
        ...current.slice(-29),
        {
          cohortCounts: form.cohortCounts,
          recordedAttendance: form.recordedAttendance,
          after: next.cohortCounts,
        },
      ]);
    }
    setForm((state) => (state === form ? next : setActivityCohortCount(state, id, gender, value)));
  }
  const undo =
    previous &&
    (() => {
      setForm((state) => ({
        ...state,
        cohortCounts: previous.cohortCounts,
        recordedAttendance: previous.recordedAttendance,
      }));
      setHistory(current.slice(0, -1));
    });
  return { changeCount, undo };
}

export function AttendanceHeading({
  total,
  tap,
  onChange,
  undo,
}: {
  undo?: () => void;
  total: number;
  tap: boolean;
  onChange: (value: boolean) => void;
}) {
  const { t } = useTranslation('common');
  return (
    <div className="me-attendance">
      <strong>{t('mobileEditor.attendance')}</strong>
      <span>{total}</span>
      <div className="ml-auto flex gap-2">
        {undo && (
          <IconButton variant="ghost" aria-label={t('mobileEditor.undo')} onClick={undo}>
            <RotateCcw />
          </IconButton>
        )}
        <Button variant="ghost" size="sm" aria-pressed={tap} onClick={() => onChange(!tap)}>
          {tap ? <Keyboard /> : <Hand />}
          {t(tap ? 'mobileEditor.keyboard' : 'mobileEditor.tap')}
        </Button>
      </div>
    </div>
  );
}
