import { createPortal } from 'react-dom';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';
import { ActivityBasics, ActivityHeading, AttendanceHeading, useAttendanceChange } from './MobileActivityEditor';
import { useMobileEditor } from '@/components/MobileEditorFields';
import { VisitorFeatureFields } from '@/components/VisitorFeatureFields';
import { invalidVisitorCounts } from '@/lib/visitorFeatures';
import { CategoryChips } from '@/components/CategoryChips';
import { TimeRangeFields, useTimeRangeFields } from '@/components/TimeRangeFields';
import { contributionError } from '@/lib/contributors';
import { StaffTimesButton, StaffTimeIndicator } from '@/components/StaffTimesButton';
import { ActivityContributions } from '@/components/ActivityContributions';
import { activityFormMinutes } from '@/lib/staffTimes';
import ActivityPlanningNotice from '@/components/ActivityPlanningNotice';
import { usePublicConfig } from '@/lib/publicConfig';
import {
  selectActivityCategory,
  SINGLE_CATEGORY_MESSAGE,
} from '@/lib/activityCategories';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { Boxes, Plus as PlusIcon, Save as SaveIcon } from 'lucide-react';
import ActivityExecutionStatusControl from '@/components/ActivityExecutionStatusControl';
import { useCreateActivity } from '@/lib/activities';
import { activityStatusForDate, activityToday } from '@/lib/activityExecutionStatus';
import { useProjects, type Project } from '@/lib/projects';
import { useLocations } from '@/lib/locations';
import {
  useTags,
  useCohorts,
  useCategories,
  useCreateCategory,
  useCreateTag,
  useTaxonomyAccess,
  useUpdateCategory,
  useUpdateTag,
  type Cohort,
} from '@/lib/taxonomy';
import { useCreateStaff, useStaff } from '@/lib/staff';
import ActivityCohortCountField from '@/components/ActivityCohortCountField';
import ActivityCohortTotalsRow from '@/components/ActivityCohortTotalsRow';
import ActivityTapModeIcon from '@/components/ActivityTapModeIcon';
import ProjectPickerModal from './ProjectPickerModal';
import ProtectedImage from '@/components/ProtectedImage';
import { useToast } from '@/components/Toast';
import Toggle from '@/components/Toggle';
import ConfirmModal from '@/components/ConfirmModal';
import { getSelectableTaxonomyChipStyle } from '@/lib/taxonomyChipStyles';
import { useActivityModalCountMode } from '@/lib/useActivityModalCountMode';
import { useFocusedFieldVisibility } from '@/lib/useFocusedFieldVisibility';
import { useEditorShortcuts } from '@/lib/useEditorShortcuts';
import { useAuth } from '@/lib/auth';
import { useActivityInlineCreation } from './useActivityInlineCreation';
import {
  type ActivityFormState,
  buildActivitySavePayload,
  applyActivityProjectDefaults,
  changeActivityDate,
  getActivityEditorValidation,
  createActivityDraft,
  useNewActivityDefaults,
  type GenderKey,
  getCohortSums,
  getActivityFormSnapshot,
  getStaffGroupMembers,
  getWeekdayLabel,
} from './activityEditorShared';
import { useTranslation } from 'react-i18next';
import { autoT } from '@/i18n/auto';
import { EditorActions, EditorHeader, EditorSurface } from '@/components/ui/EditorFrame';
import { Button } from '@/components/ui/Button';
import SingleLineTextField from '@/components/SingleLineTextField';
import { useUnsavedChangesGuard } from '@/lib/useUnsavedChangesGuard';

export default function ActivityCreatePage() {
  const { t } = useTranslation(['activities', 'common']);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const location = useLocation();
  const qpProjectId = params.get('projectId') || undefined;
  const qpDate = params.get('date') || undefined;

  const { data: projects } = useProjects({ archived: false });
  const { data: staff } = useStaff({ active: true });
  const { data: allStaff } = useStaff();
  const { data: tags } = useTags({ active: true });
  const { data: allTags } = useTags();
  const { data: categories } = useCategories({ active: true });
  const { data: allCategories } = useCategories();
  const { data: cohorts } = useCohorts({ active: true });
  const { data: locations } = useLocations({ active: true });
  const { data: taxonomyAccess } = useTaxonomyAccess();
  const categoryConfig = usePublicConfig();
  const categoryMode = categoryConfig.data?.activityCategoryMode ?? 'multiple';
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const createTag = useCreateTag();
  const updateTag = useUpdateTag();
  const createStaff = useCreateStaff();
  const create = useCreateActivity();
  const { showToast } = useToast();
  const { user } = useAuth();
  const mobile = useMobileEditor();
  const { isMobile, tapModeEnabled, setTapModePreferred } = useActivityModalCountMode();
  const submitLockedRef = useRef(false);
  const editorRef = useRef<HTMLDivElement>(null);
  useBodyScrollLock(mobile);
  const handleFieldFocus = useFocusedFieldVisibility(editorRef, true, mobile ? 'container' : 'document');

  const [picker, setPicker] = useState(false);
  const [errorOpen, setErrorOpen] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<{ date?: string; project?: string }>({});
  const dateFieldRef = useRef<HTMLInputElement | null>(null);
  const projectFieldRef = useRef<HTMLButtonElement | null>(null);
  const [form, setForm] = useState<ActivityFormState>(() => createActivityDraft(qpDate || activityToday(), qpProjectId));
  const { discardDialog, requestDiscard, reset } = useUnsavedChangesGuard(form, {
    getSnapshot: getActivityFormSnapshot,
  });
  const initialFormBaselineSetRef = useRef(false);

  const selectedProject: Project | undefined = useMemo(() => {
    const id = form.projectId || qpProjectId;
    return (projects || []).find((p) => p.id === id);
  }, [projects, qpProjectId, form.projectId]);
  const selectedDateWeekday = useMemo(() => getWeekdayLabel(form.date, true), [form.date]);
  const cohortSums = useMemo(() => getCohortSums(form.cohortCounts), [form.cohortCounts]);
  const { changeCount, undo } = useAttendanceChange({ form, setForm }, mobile);
  const cohortTotal = cohortSums.m + cohortSums.w + cohortSums.d;
  const { countsLocked, mustClearCounts, tooManyCategories } = getActivityEditorValidation(form, categoryMode, selectedProject);
  const timeRange = useTimeRangeFields(form.start, form.end, true);
  const employeeStaff = useMemo(() => getStaffGroupMembers(allStaff ?? staff, 'employee', form.staffIds), [allStaff, staff, form.staffIds]);
  const volunteerStaff = useMemo(() => getStaffGroupMembers(allStaff ?? staff, 'volunteer', form.staffIds), [allStaff, staff, form.staffIds]);
  const helperStaff = useMemo(() => getStaffGroupMembers(allStaff ?? staff, 'helper', form.staffIds), [allStaff, staff, form.staffIds]);
  const activityInlineCreation = useActivityInlineCreation({
    allCategories,
    allTags,
    allStaff,
    taxonomyAccess,
    categoryMode,
    user,
    setForm,
    showToast,
    createCategory,
    updateCategory,
    createTag,
    updateTag,
    createStaff,
  });
  const {
    addActionButtonClassName,
    canCreateOwnCategories,
    canCreateOwnTags,
    canManageStaff,
    openCategoryCreate,
    openTagCreate,
    openStaffCreate,
  } = activityInlineCreation;

  useNewActivityDefaults(setForm, selectedProject, { tags, staff, categoryMode: categoryConfig.data?.activityCategoryMode },
    locations?.length === 1 ? locations[0].id : undefined);

  // Project defaults are loaded asynchronously. Treat that initial prefill as the
  // starting point, not as an edit the user needs to discard.
  const initialFormReady = Boolean(projects && locations && tags && categories && staff);
  useEffect(() => {
    if (!initialFormReady || initialFormBaselineSetRef.current) return;
    const frame = window.requestAnimationFrame(() => {
      if (initialFormBaselineSetRef.current) return;
      reset(form);
      initialFormBaselineSetRef.current = true;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [categories, form, initialFormReady, locations, projects, reset, staff, tags]);

  const handleSave = () => {
    if (mustClearCounts) {
      setErrorOpen(t('common:executionStatus.clearCountsHint'));
      return;
    }
    if (form.executionStatus === 'completed' && invalidVisitorCounts(form.visitorFeatures, cohortTotal)) {
      showToast('Bitte die Besuchermerkmale unter „Summe“ prüfen.', { type: 'error' });
      return;
    }
    if (tooManyCategories) {
      showToast(SINGLE_CATEGORY_MESSAGE, { type: 'error' });
      return;
    }
    if (create.isPending || submitLockedRef.current) return;

    const nextErrors = {
      ...(!form.date ? { date: t('quickAdd.chooseDate') } : {}),
      ...(!form.projectId ? { project: t('quickAdd.chooseProject') } : {}),
    };
    if (Object.keys(nextErrors).length) {
      setValidationErrors(nextErrors);
      window.requestAnimationFrame(() => {
        const target = nextErrors.date ? dateFieldRef.current : projectFieldRef.current;
        target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target?.focus({ preventScroll: true });
      });
      return;
    }
    if (!timeRange.validate()) return;
    setValidationErrors({});
    const payload = buildActivitySavePayload({
      form,
      selectedProject,
    });
    submitLockedRef.current = true;
    create.mutate(payload, {
      onSuccess: () => {
        showToast(t('quickAdd.saved'));
        navigate(-1);
      },
      onError: (error) => setErrorOpen(contributionError(error)),
    });
  };

  useEffect(() => {
    if (!create.isPending) submitLockedRef.current = false;
  }, [create.isPending]);

  const handleCancel = () => {
    // If we navigated here from the project picker route, go back two steps
    if (picker) {
      setPicker(false);
      return;
    }
    const fromPicker = (location.state as unknown as { fromProjectPicker?: boolean })
      ?.fromProjectPicker;
    requestDiscard(() => {
      if (fromPicker) navigate(-2);
      else navigate(-1);
    });
  };

  const handleShortcutClose = () => {
    if (picker) {
      setPicker(false);
      return;
    }
    if (errorOpen) {
      setErrorOpen(null);
      return;
    }
    handleCancel();
  };

  useEditorShortcuts({
    onClose: handleShortcutClose,
    onSave:
      create.isPending || picker || Boolean(errorOpen)
        ? undefined
        : handleSave,
  });

  const formSpacing = 'space-y-4';

  const titleField = (
    <div>
      <label className="block text-sm font-medium mb-1" htmlFor="activity-title">
        {t('quickAdd.titleField')}
      </label>
      <SingleLineTextField
        id="activity-title"
        value={form.title || ''}
        onValueChange={(title) => setForm({ ...form, title })}
        className="editor-field w-full border px-3 py-2"
        placeholder={t('quickAdd.titlePlaceholder')}
      />
    </div>
  );

  const editor = (
    <div ref={editorRef} onFocusCapture={handleFieldFocus} className={mobile ? 'visual-viewport-fixed z-[60]' : 'keyboard-aware-page max-w-4xl mx-auto px-3 sm:px-4 md:px-6 py-4'}>
      <EditorSurface data-mobile-editor={mobile ? 'activity' : undefined}>
        <EditorHeader
          mobileEditor={mobile ? 'activity' : undefined}
          title={mobile ? <ActivityHeading form={form} setForm={setForm} /> : t('actions.new')}
          closeLabel={t('common:actions.cancel')}
          onClose={handleCancel}
          actions={!mobile &&
            <ActivityExecutionStatusControl
              value={form.executionStatus}
              date={form.date}
              onChange={(executionStatus) =>
                setForm((current) => ({ ...current, executionStatus }))
              }
            />
          }
        />

        <form
          className={mobile ? 'me-body' : formSpacing}
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
        >
          <div className={mobile ? 'me-scroll' : `p-4 md:p-6 ${formSpacing}`}>
            {mobile ? (
              <ActivityBasics form={form} setForm={setForm} project={selectedProject}
                timeRange={timeRange} categories={categories} categoryMode={categoryMode} locations={locations}
                onCreate={canCreateOwnCategories ? openCategoryCreate : undefined}
                onPick={() => setPicker(true)}
                dateRef={dateFieldRef} projectRef={projectFieldRef} errors={validationErrors}
                onDateChange={() => setValidationErrors(errors => ({ ...errors, date: undefined }))}
              />
            ) : <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="block text-sm font-medium" htmlFor="activity-date">
                    {t('quickAdd.date')}
                  </label>
                  {selectedDateWeekday && (
                    <span className="pl-2 text-xs font-medium text-gray-500 whitespace-nowrap">
                      {selectedDateWeekday}
                    </span>
                  )}
                </div>
                <input
                  ref={dateFieldRef}
                  id="activity-date"
                  type="date"
                  value={(form.date || '').slice(0, 10)}
                  onChange={(e) => {
                    setForm(changeActivityDate(form, e.target.value));
                    setValidationErrors((errors) => ({ ...errors, date: undefined }));
                  }}
                  aria-invalid={Boolean(validationErrors.date)}
                  aria-describedby={validationErrors.date ? 'activity-date-error' : undefined}
                  className={`editor-field w-full border px-3 py-2 ${validationErrors.date ? 'border-red-500' : ''}`}
                />
                {validationErrors.date ? (
                  <p id="activity-date-error" className="mt-1 text-sm text-red-700">
                    {validationErrors.date}
                  </p>
                ) : null}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" htmlFor="location-select">
                  {t('quickAdd.location')}
                </label>
                <select
                  id="location-select"
                  value={form.locationId || ''}
                  onChange={(e) => setForm({ ...form, locationId: e.target.value })}
                  className="editor-field w-full border px-3 py-2"
                >
                  <option value="">{t('quickAdd.selectLocation')}</option>
                  {(locations || []).map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {titleField}

            <div>
              <label className="block text-sm font-medium mb-1" htmlFor="activity-project">
                {t('quickAdd.project')}
              </label>
              {selectedProject ? (
                <button
                  ref={projectFieldRef}
                  id="activity-project"
                  type="button"
                  onClick={() => setPicker(true)}
                  aria-invalid={Boolean(validationErrors.project)}
                  aria-describedby={validationErrors.project ? 'activity-project-error' : undefined}
                  className={`editor-field w-full border p-2 flex items-center gap-3 text-left ${validationErrors.project ? 'border-red-500' : ''}`}
                >
                  <div
                    className="w-12 h-10 rounded overflow-hidden flex items-center justify-center"
                    style={
                      selectedProject.imageUrl
                        ? undefined
                        : {
                            backgroundColor:
                              selectedProject.color || 'var(--interactive-soft-strong)',
                          }
                    }
                  >
                    {selectedProject.imageUrl ? (
                      <ProtectedImage
                        src={selectedProject.imageUrl}
                        alt={selectedProject.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Boxes className="w-6 h-6 text-white/90" />
                    )}
                  </div>
                  <div>
                    <div className="font-medium text-viridian">{selectedProject.title}</div>
                    <div className="text-xs text-gray-600">
                      {selectedProject.targetGroup || '—'}
                    </div>
                  </div>
                </button>
              ) : (
                <button
                  ref={projectFieldRef}
                  id="activity-project"
                  type="button"
                  onClick={() => setPicker(true)}
                  aria-invalid={Boolean(validationErrors.project)}
                  aria-describedby={validationErrors.project ? 'activity-project-error' : undefined}
                  className={`editor-field w-full border p-3 text-left text-gray-600 ${validationErrors.project ? 'border-red-500' : ''}`}
                >
                  {t('quickAdd.selectProject')}
                </button>
              )}
              {validationErrors.project ? (
                <p id="activity-project-error" className="mt-1 text-sm text-red-700">
                  {validationErrors.project}
                </p>
              ) : null}
            </div>

            <TimeRangeFields
              range={timeRange}
              onStartChange={(start) => setForm((current) => ({ ...current, start }))}
              onEndChange={(end) => setForm((current) => ({ ...current, end }))}
            />
            </>}

            {/* Cohort breakdown per gender */}
            <ActivityPlanningNotice status={form.executionStatus} date={form.date} hasCounts={cohortTotal > 0}
                onClearCounts={() => setForm((current) => ({ ...current, cohortCounts: {}, visitorFeatures: [] }))}
                onDocument={() => setForm((current) => ({ ...current, executionStatus: 'completed' }))} />
            <fieldset disabled={countsLocked} hidden={mobile && countsLocked && !cohortTotal} className="min-w-0">
              {mobile ? <AttendanceHeading undo={undo} total={cohortTotal} tap={tapModeEnabled} onChange={setTapModePreferred} /> : (
              <div className="mb-1 flex items-center justify-between gap-3">
                <label className="block text-sm font-medium">{autoT('ui_4d34ac48c54e')}</label>
                {isMobile && (
                  <Toggle
                    checked={tapModeEnabled}
                    onChange={setTapModePreferred}
                    ariaLabel={autoT('ui_b0e6c7b8314b')}
                    label={<ActivityTapModeIcon />}
                    className="shrink-0 gap-1 flex-row-reverse"
                  />
                )}
              </div>)}
              {tapModeEnabled && (
                <div className="mb-2 text-[11px] text-gray-500">{t('quickAdd.tapHelp')}</div>
              )}
              <div className={mobile ? 'me-card me-counts' : 'space-y-2'}>
                <div className="activity-cohort-grid">
                  <span className="text-xs text-gray-500">{mobile && t('common:mobileEditor.age')}</span>
                  <span
                    className="activity-cohort-column-icon"
                    title={t('quickAdd.male')}
                    aria-label={t('quickAdd.male')}
                  >
                    {autoT('ui_6b0d31c0d563')}
                  </span>
                  <span
                    className="activity-cohort-column-icon"
                    title={t('quickAdd.female')}
                    aria-label={t('quickAdd.female')}
                  >
                    {autoT('ui_aff024fe4ab0')}
                  </span>
                  <span
                    className="activity-cohort-column-icon"
                    title={t('quickAdd.diverse')}
                    aria-label={t('quickAdd.diverse')}
                  >
                    {autoT('ui_3c363836cf4e')}
                  </span>
                  <span
                    className="text-xs text-gray-600 font-medium text-center"
                    title={t('quickAdd.total')}
                    aria-label={t('quickAdd.total')}
                  >
                    {autoT('ui_ccb9fecbb241')}
                  </span>
                </div>
                {(cohorts || []).map((c: Cohort, rowIndex: number) => {
                  const entry = form.cohortCounts?.[c.id] || { m: 0, w: 0, d: 0 };
                  const rowTotal = (entry.m || 0) + (entry.w || 0) + (entry.d || 0);
                  const genders: GenderKey[] = ['m', 'w', 'd'];
                  const handleKeyDown = (
                    e: React.KeyboardEvent<HTMLInputElement>,
                    currentRow: number,
                    g: GenderKey,
                  ) => {
                    const list = cohorts || [];
                    const col = genders.indexOf(g);
                    let nextRow = currentRow;
                    let nextCol = col;
                    if (e.key === 'Enter' || e.key === 'ArrowRight') {
                      e.preventDefault();
                      nextCol = col + 1;
                      if (nextCol >= genders.length) {
                        nextCol = 0;
                        nextRow = currentRow + 1;
                      }
                    } else if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      nextCol = col - 1;
                      if (nextCol < 0) {
                        nextCol = genders.length - 1;
                        nextRow = Math.max(0, currentRow - 1);
                      }
                    } else if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      nextRow = currentRow + 1;
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      nextRow = Math.max(0, currentRow - 1);
                    } else {
                      return;
                    }
                    const targetC = list[nextRow] as Cohort | undefined;
                    const targetG = genders[nextCol];
                    if (targetC && targetG) {
                      const el = document.querySelector<HTMLInputElement>(
                        `input[data-cohort-id='${targetC.id}'][data-gender='${targetG}']`,
                      );
                      el?.focus();
                      el?.select();
                    }
                  };
                  const ageLabel = (() => {
                    const from = typeof c.minAge === 'number' ? c.minAge : undefined;
                    const to = typeof c.maxAge === 'number' ? c.maxAge : undefined;
                    if (from != null && to != null) return `${from}–${to} Jahre`;
                    if (from != null) return `ab ${from} Jahre`;
                    if (to != null) return `bis ${to} Jahre`;
                    return '';
                  })();
                  return (
                    <div key={c.id} className="activity-cohort-grid">
                      <span className="min-w-0 text-sm text-gray-700 leading-tight">
                        <div className="break-words">{c.name}</div>
                        {ageLabel && (!mobile || c.name.replace(/[-—]/g, '–').trim() !== ageLabel) && (
                          <div className="text-[11px] text-gray-500 leading-tight">{ageLabel}</div>
                        )}
                      </span>
                      {(['m', 'w', 'd'] as const).map((g) => (
                        <ActivityCohortCountField
                          disabled={countsLocked}
                          key={g}
                          mode={tapModeEnabled ? 'tap' : 'input'}
                          value={entry[g] || 0}
                          onChange={(value) => changeCount(c.id, g, value)}
                          onKeyDown={
                            tapModeEnabled ? undefined : (e) => handleKeyDown(e, rowIndex, g)
                          }
                          cohortId={c.id}
                          gender={g}
                          placeholder={mobile ? '0' : g}
                          ariaLabel={`${c.name} ${g.toUpperCase()}`}
                        />
                      ))}
                      <div className="flex h-12 items-center justify-center rounded border border-gray-200 bg-gray-50 text-sm font-medium tabular-nums text-gray-600 md:h-9">
                        {rowTotal}
                      </div>
                    </div>
                  );
                })}
                <ActivityCohortTotalsRow
                  male={cohortSums.m}
                  female={cohortSums.w}
                  diverse={cohortSums.d}
                  total={cohortTotal}
                />
              </div>
            </fieldset>
            {!countsLocked && form.executionStatus === 'completed' && (
              <VisitorFeatureFields tapMode={tapModeEnabled} total={cohortTotal} value={form.visitorFeatures}
                projectId={form.projectId} type={selectedProject?.type}
                onChange={visitorFeatures => setForm(current => ({ ...current, visitorFeatures }))} />
             )}
            {form.executionStatus !== 'completed' && !!form.visitorFeatures?.length && (
              <p className="text-sm text-amber-700">Beim Speichern werden die Besuchermerkmale entfernt.</p>
            )}

            {mobile && <h3 className="me-section">{t('quickAdd.additionalDetails')}</h3>}
            <details className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3 md:p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium text-[var(--text-primary)]">
                <span>{t('quickAdd.assignment')}</span>
                <span className="text-xs font-normal text-[var(--text-secondary)]">
                  {t('quickAdd.assignmentSummary', {
                    tags: form.tagIds?.length || 0,
                    staff: form.staffIds?.length || 0,
                  })}
                </span>
              </summary>
              <div className="mt-4 space-y-4">
                {/* Kategorien: ausblenden bei "Offene Tür" */}
                {!mobile && selectedProject?.type !== 'open_door' && (
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <label className="block text-sm font-medium">{t('filters.categories')}</label>
                      {canCreateOwnCategories ? (
                        <button
                          type="button"
                          onClick={openCategoryCreate}
                          className={addActionButtonClassName}
                        >
                          <PlusIcon className="h-4 w-4" />
                          {t('quickAdd.add')}
                        </button>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {categoryMode === 'single' && (
                        <p className="w-full text-xs text-[var(--text-secondary)]" role={(form.categoryIds?.length ?? 0) > 1 ? 'alert' : undefined}>
                          {(form.categoryIds?.length ?? 0) > 1 ? SINGLE_CATEGORY_MESSAGE : 'Eine Kategorie pro Aktivität auswählbar.'}
                        </p>
                      )}
                      <CategoryChips categories={categories} selectedIds={form.categoryIds}
                        onToggle={id => setForm({ ...form, categoryIds: selectActivityCategory(form.categoryIds, id, categoryMode) })}
                      />
                      {(categories || []).length === 0 && (
                        <span className="text-xs text-gray-400">{t('quickAdd.noCategories')}</span>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <label className="block text-sm font-medium">{t('filters.tags')}</label>
                    {canCreateOwnTags ? (
                      <button
                        type="button"
                        onClick={openTagCreate}
                        className={addActionButtonClassName}
                      >
                        <PlusIcon className="h-4 w-4" />
                        {t('quickAdd.add')}
                      </button>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(tags || []).map((t) => {
                      const active = form.tagIds?.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            const set = new Set(form.tagIds || []);
                            if (set.has(t.id)) set.delete(t.id);
                            else set.add(t.id);
                            setForm({ ...form, tagIds: Array.from(set) });
                          }}
                          className="px-2 py-1 rounded-full text-xs border"
                          style={getSelectableTaxonomyChipStyle(active, t.color)}
                        >
                          {t.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Staff multi-select split by roles */}
                {employeeStaff.length > 0 && (
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <label className="block text-sm font-medium">{t('filters.staff')}</label>
                      {canManageStaff ? (
                        <button
                          type="button"
                          onClick={() => openStaffCreate('employee')}
                          className={addActionButtonClassName}
                        >
                          <PlusIcon className="h-4 w-4" />
                          {t('quickAdd.add')}
                        </button>
                      ) : null}
                      <StaffTimesButton form={form} staff={allStaff ?? staff ?? []} onChange={staffTimes => setForm(current => ({ ...current, staffTimes }))} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {employeeStaff.map((s) => {
                        const active = form.staffIds?.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              const set = new Set(form.staffIds || []);
                              if (set.has(s.id)) set.delete(s.id);
                              else set.add(s.id);
                              setForm({ ...form, staffIds: Array.from(set) });
                            }}
                            className={`px-2 py-1 rounded-full text-xs border ${
                              active ? 'bg-viridian text-white' : 'bg-white text-gray-700'
                            }`}
                          >
                            {s.name}{s.active === false ? ` (${t('common:staffSelection.archived')})` : ''}
                          <StaffTimeIndicator form={form} staffId={s.id} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {volunteerStaff.length > 0 && (
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <label className="block text-sm font-medium">
                        {autoT('ui_4ac524334f49')}
                      </label>
                      {canManageStaff ? (
                        <button
                          type="button"
                          onClick={() => openStaffCreate('volunteer')}
                          className={addActionButtonClassName}
                        >
                          <PlusIcon className="h-4 w-4" />
                          {t('quickAdd.add')}
                        </button>
                      ) : null}
                      <StaffTimesButton form={form} staff={allStaff ?? staff ?? []} onChange={staffTimes => setForm(current => ({ ...current, staffTimes }))} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {volunteerStaff.map((s) => {
                        const active = form.staffIds?.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              const set = new Set(form.staffIds || []);
                              if (set.has(s.id)) set.delete(s.id);
                              else set.add(s.id);
                              setForm({ ...form, staffIds: Array.from(set) });
                            }}
                            className={`px-2 py-1 rounded-full text-xs border ${
                              active ? 'bg-cambridge-blue text-white' : 'bg-white text-gray-700'
                            }`}
                          >
                            {s.name}{s.active === false ? ` (${t('common:staffSelection.archived')})` : ''}
                          <StaffTimeIndicator form={form} staffId={s.id} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {helperStaff.length > 0 && (
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <label className="block text-sm font-medium">
                        {autoT('ui_01bfae305e69')}
                      </label>
                      {canManageStaff ? (
                        <button
                          type="button"
                          onClick={() => openStaffCreate('helper')}
                          className={addActionButtonClassName}
                        >
                          <PlusIcon className="h-4 w-4" />
                          {t('quickAdd.add')}
                        </button>
                      ) : null}
                      <StaffTimesButton form={form} staff={allStaff ?? staff ?? []} onChange={staffTimes => setForm(current => ({ ...current, staffTimes }))} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {helperStaff.map((s) => {
                        const active = form.staffIds?.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              const set = new Set(form.staffIds || []);
                              if (set.has(s.id)) set.delete(s.id);
                              else set.add(s.id);
                              setForm({ ...form, staffIds: Array.from(set) });
                            }}
                            className={`px-2 py-1 rounded-full text-xs border ${
                              active
                                ? 'bg-amber-400 text-white'
                                : 'bg-[var(--surface-1)] text-[var(--text-primary)]'
                            }`}
                          >
                            {s.name}{s.active === false ? ` (${t('common:staffSelection.archived')})` : ''}
                          <StaffTimeIndicator form={form} staffId={s.id} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </details>



            <details className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] p-3 md:p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium text-[var(--text-primary)]">
                <span>{mobile ? t('common:mobileEditor.titleNotes') : t('quickAdd.additionalDetails')}</span>
                <span className="text-xs font-normal text-[var(--text-secondary)]">
                  {mobile ? form.title : t('quickAdd.notesSummary')}
                </span>
              </summary>
            {mobile && titleField}
            <ActivityContributions value={form.contributions || []} onChange={contributions => setForm(current => ({ ...current, contributions }))}
              startTime={form.start} endTime={form.end} durationMinutes={activityFormMinutes(form)} completed={activityStatusForDate(form.executionStatus, form.date) === 'completed'} />
              <div className="mt-4">
                <label className="block text-sm font-medium mb-1" htmlFor="activity-notes">
                  {t('quickAdd.notes')}
                </label>
                <textarea
                  id="activity-notes"
                  value={form.notes || ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={3}
                  className="editor-field w-full border px-3 py-2"
                  placeholder={t('quickAdd.notesPlaceholder')}
                  aria-label={t('quickAdd.notes')}
                />
              </div>
            </details>
          </div>
          <EditorActions
            secondary={
              <Button variant="secondary" size="lg" onClick={handleCancel}>
                {t('common:actions.cancel')}
              </Button>
            }
            primary={
              <Button
                type="submit"
                size="lg"
                disabled={
                  create.isPending || picker || Boolean(errorOpen)
                }
              >
                <SaveIcon className="h-4 w-4" />
                {create.isPending ? t('common:language.saving') : t('quickAdd.save')}
              </Button>
            }
          />
        </form>
      </EditorSurface>

      {picker && (
        <ProjectPickerModal
          onPick={(project) => {
            setForm(form => applyActivityProjectDefaults(form, project, { tags, staff, categoryMode, previousProject: mobile ? selectedProject : undefined }));
            setValidationErrors((errors) => ({ ...errors, project: undefined }));
            setPicker(false);
          }}
          onClose={() => setPicker(false)}
        />
      )}

      {activityInlineCreation.modals}

      <ConfirmModal
        open={Boolean(errorOpen)}
        title={t('quickAdd.error')}
        message={errorOpen || ''}
        onCancel={() => setErrorOpen(null)}
        onConfirm={() => setErrorOpen(null)}
        showCancel={false}
        confirmLabel={autoT('ui_9ce3bd4224c8')}
      />
      {discardDialog}
    </div>
  );
  return mobile ? createPortal(editor, document.body) : editor;
}
