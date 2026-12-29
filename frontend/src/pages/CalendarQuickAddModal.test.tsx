import { applyActivityProjectDefaults } from './activityEditorShared';
import { activityToday } from '@/lib/activityExecutionStatus';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Activity } from '@/lib/activities';
import type { Project } from '@/lib/projects';
import type { StaffMember } from '@/lib/staff';
import ActivityQuickAdd from './CalendarQuickAddModal';
import ActivityEditPage from './ActivityEditPage';
import ActivityCreatePage from './ActivityCreatePage';
import { MemoryRouter } from 'react-router-dom';

const state = vi.hoisted(() => ({ activity: undefined as Activity | undefined, mutate: vi.fn(), empty: [], projects: [] as Project[], tags: [{ id: 'tag-1', name: 'Projekt-Tag' }], categoryMode: 'multiple', categories: [{ id: 'c1', name: 'Sport' }, { id: 'c2', name: 'Musik' }], staff: [] as StaffMember[] }));
vi.mock('@/lib/visitorFeatures', async original => ({
  ...await original<typeof import('@/lib/visitorFeatures')>(),
  useVisitorFeatures: () => ({ isSuccess: true, data: [{ id: 'first', name: 'Erstbesuche', active: true, kind: 'count', options: ['Anzahl'] }] }),
}));
vi.mock('@/lib/activities', () => ({
  useActivity: () => ({ data: state.activity }),
  useCreateActivity: () => ({ mutate: state.mutate }),
  useUpdateActivity: () => ({ mutate: state.mutate }),
  useRemoveActivity: () => ({ mutate: vi.fn() }),
}));
vi.mock('@/lib/publicConfig', () => ({ usePublicConfig: () => ({ data: { activityCategoryMode: state.categoryMode } }) }));
vi.mock('@/lib/projects', () => ({ useProjects: () => ({ data: state.projects }) }));
vi.mock('@/lib/staff', async () => {
  const { useMemo } = await import('react');
  return {
    useStaff: (params?: { active?: boolean }) => ({
      data: useMemo(() => params?.active ? state.staff.filter((s) => s.active !== false) : state.staff, [params?.active]),
    }),
    useCreateStaff: () => ({}),
  };
});
vi.mock('@/lib/locations', () => ({ useLocations: () => ({ data: [{ id: 'loc-a', name: 'Raum A' }] }) }));
vi.mock('@/lib/taxonomy', () => ({
  useTags: () => ({ data: state.tags }), useCategories: () => ({ data: state.categories }),
  useCohorts: () => ({ data: [{ id: 'young', name: '6-9 Jahre' }, { id: 'older', name: '10-12 Jahre' }] }),
  useTaxonomyAccess: () => ({ data: {} }), useCreateCategory: () => ({}),
  useUpdateCategory: () => ({}), useCreateTag: () => ({}), useUpdateTag: () => ({}),
}));
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ user: { role: 'editor' } }), canManageSettingsDestructiveActions: () => true }));
vi.mock('@/lib/contributors', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/contributors')>(), useContributors: () => ({ isSuccess: true, data: [{ id: 'lea', name: 'Lea', active: true, color: '#123456' }] }), useSaveContributor: () => ({ mutateAsync: vi.fn() }) }));
vi.mock('@/components/Toast', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('@/components/Modal', async importOriginal => ({ ...await importOriginal<typeof import('@/components/Modal')>(), useModalHistory: () => ({ dismiss: vi.fn(), dismissWithoutCallback: vi.fn() }) }));
vi.mock('@/lib/useActivityModalCountMode', () => ({ useActivityModalCountMode: () => ({ isMobile: false, tapModeEnabled: false }) }));
vi.mock('./useActivityInlineCreation', () => ({ useActivityInlineCreation: () => ({}) }));
vi.mock('./ProjectPickerModal', () => ({ default: () => null }));
vi.mock('@/components/ProtectedImage', () => ({ default: () => null }));

function activity(version: number, youngWomen: number): Activity {
  return {
    id: 'activity-1', version, date: '2026-09-05', type: 'event', title: 'Test', projectId: 'project-1',
    startTime: '16:15', endTime: '19:15', executionStatus: 'completed',
    cohorts: [{ cohortId: 'young', m: 0, w: youngWomen, d: 0 }, { cohortId: 'older', m: 0, w: 2, d: 0 }],
  } as Activity;
}

beforeEach(() => { state.categoryMode = 'multiple'; state.activity = undefined; state.staff = []; state.projects = []; state.mutate.mockReset(); });

describe('activity editor refresh', () => {
  it.each(['page', 'calendar'])('keeps deliberately cleared project defaults after reloading choices in the %s create editor', (editor) => {
    const project: Project = { id: 'project-1', title: 'Testprojekt', type: 'event', categoryId: 'c1', tag: 'Projekt-Tag',
      defaultStaff: 'Alex', defaultStartTime: '10:00', defaultEndTime: '11:00' };
    state.projects = [project];
    state.staff = [{ id: 'alex', name: 'Alex', role: 'employee', active: true }];
    const editorView = () => editor === 'page'
      ? <MemoryRouter initialEntries={['/activities/new?projectId=project-1&date=2026-09-05']}><ActivityCreatePage /></MemoryRouter>
      : <ActivityQuickAdd dateISO="2026-09-05" project={project} onClose={vi.fn()} />;
    const { rerender } = render(editorView());
    for (const name of ['Sport', 'Projekt-Tag', 'Alex']) fireEvent.click(screen.getByRole('button', { name }));
    state.projects = [{ ...project }];
    state.tags = [...state.tags];
    rerender(editorView());
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate.mock.calls[0][0]).toMatchObject({ categoryIds: [], tagIds: [], staffIds: [], durationMinutes: 60 });
  });

  it.each(['page', 'calendar'])('uses the edited duration for staff overrides and automatic contributions in the %s editor', (editor) => {
    state.staff = [{ id: 'alex', name: 'Alex', role: 'employee', active: true }];
    const initial = { ...activity(1, 0), durationMinutes: 60, startTime: '10:00', endTime: '11:00',
      staff: state.staff, contributions: [{ contributorId: 'lea', minutes: 60 }] };
    state.activity = initial;
    render(editor === 'page' ? <MemoryRouter><ActivityEditPage /></MemoryRouter> :
      <ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Ende'), { target: { value: '12:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Einsatzzeiten anpassen' }));
    fireEvent.change(screen.getByRole('slider', { name: 'Alex: Einsatzzeit' }), { target: { value: '60' } });
    fireEvent.click(screen.getByRole('button', { name: 'Übernehmen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate.mock.calls[0][0].data).toMatchObject({
      durationMinutes: 120, staffTimes: [{ staffId: 'alex', minutes: 60 }], contributions: [{ contributorId: 'lea', minutes: 120 }],
    });
  });

  it.each(['page', 'calendar'])('persists a cleared activity location through the %s editor', (editor) => {
    const initial = { ...activity(1, 0), locationId: 'loc-a' };
    state.activity = initial;
    render(editor === 'page' ? <MemoryRouter><ActivityEditPage /></MemoryRouter> :
      <ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    const select = screen.getByDisplayValue('Raum A');
    expect(select).toHaveValue('loc-a');
    fireEvent.change(select, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate.mock.calls[0][0].data).toMatchObject({ locationId: null });
  });

  it.each(['page', 'calendar'])('keeps aggregate-only attendance when only notes change in the %s editor', (editor) => {
    const initial = { ...activity(1, 0), cohorts: [], countMale: 4, countFemale: 6, countTotal: 12 };
    state.activity = initial;
    render(editor === 'page' ? <MemoryRouter><ActivityEditPage /></MemoryRouter> :
      <ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    expect(screen.getByText('12')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Notizen'), { target: { value: 'New notes' } });
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    const { data } = state.mutate.mock.calls[0][0];
    expect(data).toMatchObject({ notes: 'New notes', expectedVersion: 1 });
    for (const field of ['cohorts', 'countTotal', 'countMale', 'countFemale', 'countDiverse']) {
      expect(data).not.toHaveProperty(field);
    }
  });

  it.each(['page', 'calendar'])('allows explicitly clearing legacy attendance before planning in the %s editor', (editor) => {
    const initial = { ...activity(1, 0), cohorts: [], countTotal: 12 };
    state.activity = initial;
    render(editor === 'page' ? <MemoryRouter><ActivityEditPage /></MemoryRouter> :
      <ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: '2099-11-19' } });
    fireEvent.click(screen.getByRole('button', { name: 'Besucherzahlen entfernen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate.mock.calls[0][0].data).toMatchObject({
      executionStatus: 'planned', cohorts: [], countTotal: 0, countMale: 0, countFemale: 0, countDiverse: 0,
    });
  });

  it('offers contributions in the calendar modal and saves explicit minutes', () => {
    const initial = activity(1, 4);
    render(<ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    expect(screen.getByRole('region', { name: 'Mitwirkende' }).closest('details')).not.toBeNull();
    expect(screen.getByRole('region', { name: 'Mitwirkende' }).closest('details')?.parentElement?.children).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Lea' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mitwirkungszeiten anpassen' }));
    fireEvent.change(screen.getByRole('slider', { name: 'Lea: Mitwirkungszeit' }), { target: { value: '45' } });
    fireEvent.click(screen.getByRole('button', { name: 'Übernehmen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ contributions: [{ contributorId: 'lea', minutes: 45 }] }) }), expect.anything());
  });

  it('opens the standalone editor when its activity arrives after the initial render', async () => {
    const { rerender } = render(<MemoryRouter><ActivityEditPage /></MemoryRouter>);
    expect(screen.queryByLabelText('Notizen')).not.toBeInTheDocument();

    state.activity = { ...activity(1, 4), notes: 'Existing notes' };
    rerender(<MemoryRouter><ActivityEditPage /></MemoryRouter>);

    await waitFor(() => expect(screen.getByLabelText('Notizen')).toHaveValue('Existing notes'));
    expect(screen.getByRole('button', { name: 'Speichern' })).toBeEnabled();
  });

  it.each(['single', 'multiple'])('saves the category selection in %s mode', (mode) => {
    state.categoryMode = mode;
    const initial = activity(1, 4);
    render(<ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sport' }));
    fireEvent.click(screen.getByRole('button', { name: 'Musik' }));
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ categoryIds: mode === 'single' ? ['c2'] : ['c1', 'c2'] }) }), expect.anything());
  });

  it('keeps existing multiple categories visible and blocks saving until reduced in single mode', () => {
    state.categoryMode = 'single';
    const initial = { ...activity(1, 4), categories: state.categories } as Activity;
    render(<ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('nur eine Kategorie');
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Sport' }));
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ categoryIds: ['c2'] }) }), expect.anything());
  });

  it('shows assigned archived staff, saves them unchanged, and lets users remove them', () => {
    state.staff = [
      { id: 'archived', name: 'Former member', role: 'employee', active: false },
      { id: 'other', name: 'Unassigned archive', role: 'employee', active: false },
    ];
    const initial = { ...activity(1, 4), staff: [state.staff[0]] } as Activity;
    const { unmount } = render(<ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /Unassigned archive/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ staffIds: ['archived'] }) }), expect.anything());
    unmount();
    render(<ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Former member (Archiviert)' }));
    expect(screen.queryByRole('button', { name: /Former member/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).toHaveBeenLastCalledWith(expect.objectContaining({ data: expect.objectContaining({ staffIds: [] }) }), expect.anything());
  });
  it('replaces cached 4+2 with fetched 6+2 and saves the matching version', async () => {
    const initial = activity(1, 4);
    const { rerender } = render(<ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    expect(screen.getByLabelText('6-9 Jahre W')).toHaveValue(4);
    state.activity = activity(2, 6);
    rerender(<ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    await waitFor(() => expect(screen.getByLabelText('6-9 Jahre W')).toHaveValue(6));
    expect(screen.getByLabelText('10-12 Jahre W')).toHaveValue(2);
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ expectedVersion: 2 }) }), expect.anything());
  });

  it('preserves local edits and their original version when remote data changes', async () => {
    const initial = activity(1, 4);
    const { rerender } = render(<ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('6-9 Jahre W'), { target: { value: '5' } });
    expect(screen.getByLabelText('6-9 Jahre W')).toHaveValue(5);
    const unload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    state.activity = activity(2, 6);
    rerender(<ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    expect(screen.getByLabelText('6-9 Jahre W')).toHaveValue(5);
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ expectedVersion: 1 }) }), expect.anything());
  });
});


describe('planned activity workflow', () => {
  const future = '2099-11-19';
  const plan = () => ({ ...activity(1, 0), date: future, executionStatus: 'planned', cohorts: [] }) as Activity;
  it('opens a future calendar entry as planned with disabled counts and saves that status', () => {
    render(<ActivityQuickAdd dateISO={future} project={{ id: 'project-1', title: 'Sport', type: 'event', defaultStartTime: '15:00', defaultEndTime: '17:00' } as never} onClose={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Geplant' })).toBeInTheDocument();
    expect(screen.getByLabelText('6-9 Jahre W')).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Geplant' }));
    expect(screen.queryByRole('menuitemradio', { name: 'Stattgefunden' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Geplant' }));
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({ executionStatus: 'planned', countTotal: 0, cohorts: [] }), expect.anything());
  });
  it.each([activityToday(), '2020-11-01'])('documents a plan moved to %s by default', (date) => {
    render(<ActivityQuickAdd dateISO={future} activity={plan()} onClose={vi.fn()} />);
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: date } });
    expect(screen.getByRole('button', { name: 'Stattgefunden' })).toBeInTheDocument();
    expect(screen.getByLabelText('6-9 Jahre W')).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate.mock.calls[0][0].data).toMatchObject({ date, executionStatus: 'completed' });
  });
  it('allows explicitly planning a new activity after moving it to today', () => {
    render(<ActivityQuickAdd dateISO={future} project={{ id: 'project-1', title: 'Sport', type: 'event', defaultStartTime: '15:00', defaultEndTime: '17:00' } as never} onClose={vi.fn()} />);
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: activityToday() } });
    fireEvent.click(screen.getByRole('button', { name: 'Stattgefunden' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Geplant' }));
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({ executionStatus: 'planned' }), expect.anything());
  });
  it('uses the same planning default on the standalone create page', () => {
    render(<MemoryRouter initialEntries={['/activities/new?date=' + future]}><ActivityCreatePage /></MemoryRouter>);
    expect(screen.getByRole('button', { name: 'Geplant' })).toBeInTheDocument();
    expect(screen.getByLabelText('6-9 Jahre W')).toBeDisabled();
  });
  it('keeps overdue plans pending and unlocks counts only when documenting', () => {
    const initial = { ...plan(), date: '2020-11-01' };
    render(<ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    expect(screen.getByText('Dokumentation offen')).toBeInTheDocument();
    expect(screen.getByLabelText('6-9 Jahre W')).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Durchführung dokumentieren' }));
    expect(screen.getByLabelText('6-9 Jahre W')).toBeEnabled();
    fireEvent.change(screen.getByLabelText('6-9 Jahre W'), { target: { value: '7' } });
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({ id: initial.id, data: expect.objectContaining({ executionStatus: 'completed', countTotal: 7 }) }), expect.anything());
  });
  it('does not silently discard attendance when an existing event is moved into the future', () => {
    const initial = activity(1, 4);
    render(<ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: future } });
    expect(screen.getByLabelText('6-9 Jahre W')).toHaveValue(4);
    expect(screen.getByLabelText('6-9 Jahre W')).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    fireEvent.click(screen.getByRole('button', { name: 'Besucherzahlen entfernen' }));
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ executionStatus: 'planned', countTotal: 0, cohorts: [] }) }), expect.anything());
  });
  it('can cancel a future plan without entering attendance', () => {
    const initial = plan();
    render(<ActivityQuickAdd dateISO={future} activity={initial} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Geplant' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Ausgefallen' }));
    expect(screen.getByLabelText('6-9 Jahre W')).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate.mock.calls[0][0].data).toMatchObject({ executionStatus: 'cancelled' });
    expect(state.mutate.mock.calls[0][0].data).not.toHaveProperty('countTotal');
  });
});

it('leaves missing project times empty and requires both before saving', () => {
  render(<ActivityQuickAdd dateISO="2026-11-03" project={{ id: 'project-1', title: 'Ohne Zeiten', type: 'event' } as import('@/lib/projects').Project} onClose={vi.fn()} />);
  expect(screen.getByLabelText('Start')).toHaveValue('');
  expect(screen.getByLabelText('Ende')).toHaveValue('');
  const save = screen.getByRole('button', { name: 'Speichern' });
  const start = screen.getByLabelText('Start');
  const end = screen.getByLabelText('Ende');
  expect(screen.getAllByText('--:--')).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'Uhrzeit auswählen (Start)' })).toBeVisible();
  expect(screen.queryByText('Bitte Start- und Endzeit angeben.')).toBeNull();
  fireEvent.click(save);
  expect(start).toHaveFocus();
  for (const field of [start, end]) {
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription('Bitte Start- und Endzeit angeben.');
  }
  expect(state.mutate).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Start'), { target: { value: '10:00' } });
  fireEvent.click(save);
  expect(end).toHaveFocus();
  expect(start).toHaveAttribute('aria-invalid', 'false');
  fireEvent.change(end, { target: { value: '09:00' } });
  fireEvent.click(save);
  expect(end).toHaveAccessibleDescription('Die Endzeit muss nach der Startzeit liegen.');
  expect(state.mutate).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Ende'), { target: { value: '12:00' } });
  expect(screen.getByRole('button', { name: 'Speichern' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
  expect(state.mutate).toHaveBeenCalledWith(expect.objectContaining({ startTime: '10:00', endTime: '12:00', durationMinutes: 120 }), expect.anything());
});

it('uses configured project times but keeps manually cleared fields empty', () => {
  render(<ActivityQuickAdd dateISO="2026-11-03" project={{ id: 'project-1', title: 'Mit Zeiten', type: 'event', defaultStartTime: '09:30', defaultEndTime: '11:45' } as import('@/lib/projects').Project} onClose={vi.fn()} />);
  expect(screen.getByLabelText('Start')).toHaveValue('09:30');
  expect(screen.getByLabelText('Ende')).toHaveValue('11:45');
  fireEvent.change(screen.getByLabelText('Start'), { target: { value: '' } });
  fireEvent.change(screen.getByLabelText('Ende'), { target: { value: '' } });
  expect(screen.getByLabelText('Start')).toHaveValue('');
  expect(screen.getByLabelText('Ende')).toHaveValue('');
  fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
  expect(screen.getByLabelText('Start')).toHaveFocus();
});

it('requires times on the standalone activity create and edit pages', () => {
  const view = render(<MemoryRouter initialEntries={['/activities/new?projectId=project-1']}><ActivityCreatePage /></MemoryRouter>);
  expect(screen.getByLabelText('Start')).toHaveValue('');
  expect(screen.getByLabelText('Ende')).toHaveValue('');
  fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
  expect(screen.getByLabelText('Start')).toHaveFocus();
  view.unmount();
  state.activity = activity(1, 0);
  render(<MemoryRouter><ActivityEditPage /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Start'), { target: { value: '' } });
  fireEvent.change(screen.getByLabelText('Ende'), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
  expect(screen.getByLabelText('Start')).toHaveFocus();
  expect(state.mutate).not.toHaveBeenCalled();
});

it.each(['page', 'calendar'])('keeps visitor attributes separate from attendance and checks the total in the %s editor', editor => {
  const initial = activity(1, 4);
  state.activity = initial;
  render(editor === 'page' ? <MemoryRouter><ActivityEditPage /></MemoryRouter> :
    <ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
  const input = screen.getByLabelText('Erstbesuche – Anzahl');
  expect(input).toHaveAttribute('max', '6');
  expect(input).toHaveValue(null);
  fireEvent.change(input, { target: { value: '7' } });
  expect(input).toHaveValue(6);
  fireEvent.change(input, { target: { value: '3' } });
  fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
  const patch = state.mutate.mock.calls[0][0].data;
  expect(patch.visitorFeatures).toEqual([{ featureId: 'first', counts: [3] }]);
  expect(patch).not.toHaveProperty('countTotal');
  expect(patch).not.toHaveProperty('cohorts');
});

it.each(['page', 'calendar'])('requires a correction when attendance drops below an existing visitor count in the %s editor', editor => {
  const initial = { ...activity(1, 4), visitorFeatures: [{ featureId: 'first', counts: [6] }] };
  state.activity = initial;
  render(editor === 'page' ? <MemoryRouter><ActivityEditPage /></MemoryRouter> :
    <ActivityQuickAdd dateISO={initial.date} activity={initial} onClose={vi.fn()} />);
  const input = screen.getByLabelText('Erstbesuche – Anzahl');
  const attendance = screen.getByLabelText('6-9 Jahre W');
  fireEvent.change(attendance, { target: { value: '1' } });
  expect(input).toHaveValue(6);
  expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(screen.getByText(/zusammen höchstens 3/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
  expect(state.mutate).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
  expect(state.mutate.mock.calls[0][0].data).toMatchObject({
    countTotal: 3, visitorFeatures: [{ featureId: 'first', counts: [2] }],
  });
});

describe('mobile activity editor', () => {
  const project: Project = {
    id: 'project-1', title: 'Sportgruppe', type: 'event', categoryId: 'c1',
    defaultStartTime: '15:30', defaultEndTime: '17:00',
  };

  it('updates inherited categories on a project switch and preserves manual overrides', () => {
    const next = { ...project, id: 'next', categoryId: 'c2' };
    const defaults = { previousProject: project, categoryMode: 'single' as const };
    const changeProject = (id: string) =>
      applyActivityProjectDefaults({ projectId: project.id, categoryIds: [id] }, next, defaults);
    expect(changeProject('c1').categoryIds).toEqual(['c2']);
    expect(changeProject('custom').categoryIds).toEqual(['custom']);
  });

  function showMobileEditor() {
    state.projects = [project];
    vi.stubGlobal('innerWidth', 390);
    try {
      render(
        <MemoryRouter initialEntries={['/activities/new?projectId=project-1&date=2026-03-01']}>
          <ActivityCreatePage />
        </MemoryRouter>,
      );
    } finally {
      vi.unstubAllGlobals();
    }
  }

  it('synchronizes both title fields, cancels inline changes and undoes only attendance', () => {
    showMobileEditor();
    fireEvent.click(screen.getByText('Neue Aktivität'));
    const heading = screen.getByLabelText('Titel bearbeiten');
    fireEvent.change(heading, { target: { value: 'Ballspiele' } });
    fireEvent.blur(heading);
    fireEvent.click(screen.getByText('Titel & Notizen'));
    const lowerTitle = screen.getByLabelText('Titel');
    expect(lowerTitle).toHaveValue('Ballspiele');
    fireEvent.change(screen.getByLabelText('6-9 Jahre W'), { target: { value: '3' } });
    fireEvent.change(lowerTitle, { target: { value: 'Basketball' } });
    fireEvent.click(screen.getByRole('button', { name: 'Basketball' }));
    const revised = screen.getByLabelText('Titel bearbeiten');
    fireEvent.change(revised, { target: { value: 'Verwerfen' } });
    fireEvent.keyDown(revised, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Rückgängig' }));
    expect(lowerTitle).toHaveValue('Basketball');
    expect(screen.getByLabelText('6-9 Jahre W')).toHaveValue(null);
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate.mock.calls[0][0]).toMatchObject({ title: 'Basketball', categoryIds: ['c1'] });
  });

  it.each(['single', 'multiple'])('respects %s category mode when overriding a project default', mode => {
    state.categoryMode = mode;
    showMobileEditor();
    fireEvent.click(screen.getByRole('button', { name: /Kategorie Sport/ }));
    expect(screen.getByText('Projektvorgabe')).toBeVisible();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'mus' } });
    fireEvent.click(screen.getByRole('button', { name: 'Musik' }));
    if (mode === 'multiple') fireEvent.click(screen.getByRole('button', { name: 'Fertig' }));
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }));
    expect(state.mutate.mock.calls[0][0].categoryIds).toEqual(mode === 'single' ? ['c2'] : ['c1', 'c2']);
  });
});
