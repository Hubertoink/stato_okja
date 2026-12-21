import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import SettingsVisitorFeatures from './SettingsVisitorFeatures';

const state = vi.hoisted(() => ({ canCreateOwn: true, mutate: vi.fn() }));
vi.mock('@/lib/auth', () => ({
  useAuth: () => ({ user: { role: 'admin' } }),
  canManageSettingsDestructiveActions: () => true,
}));
vi.mock('@/lib/projects', () => ({ useProjects: () => ({ data: [] }) }));
vi.mock('@/lib/orgScope', () => ({ useOrgScopedQueryState: () => ({ scopeKey: 'org' }) }));
vi.mock('@/lib/taxonomy', () => ({
  useTaxonomyAccess: () => ({ data: { visitorFeatures: { canCreateOwn: state.canCreateOwn } } }),
}));
vi.mock('@/lib/visitorFeatures', () => ({
  useVisitorFeatures: () => ({
    isSuccess: true,
    data: [
      {
        id: '1',
        active: true,
        name: 'Erstbesuche',
        kind: 'count',
        description: 'Bisheriger Hinweis',
      },
      { id: '2', active: false, name: 'Anreise', kind: 'count' },
      {
        id: '3',
        active: true,
        name: 'Ausweis',
        kind: 'binary',
        isInherited: true,
        sourceOrgName: 'Verband',
      },
    ],
  }),
  useSaveVisitorFeature: () => ({ mutate: state.mutate, reset: vi.fn() }),
}));

beforeEach(() => {
  state.canCreateOwn = true;
  state.mutate.mockReset();
});

it('shows archived items alongside active ones and protects inherited features', () => {
  render(<SettingsVisitorFeatures />);
  expect(screen.queryByText('Anreise')).toBeNull();
  expect(screen.getByText('(1)')).toBeVisible();
  fireEvent.click(screen.getByRole('switch', { name: 'Archiv' }));
  expect(screen.getByText('Erstbesuche')).toBeVisible();
  expect(screen.getByText('Archiviert')).toBeVisible();
  fireEvent.click(screen.getByLabelText('Anreise wiederherstellen'));
  expect(state.mutate).toHaveBeenCalledWith({ id: '2', active: true });
  fireEvent.click(screen.getByLabelText('Erstbesuche archivieren'));
  expect(state.mutate).toHaveBeenCalledWith({ id: '1', active: false });
  expect(screen.queryByLabelText('Ausweis bearbeiten')).toBeNull();
  expect(screen.queryByLabelText('Ausweis archivieren')).toBeNull();
});

it('creates a scoped distribution in its own dialog', () => {
  render(<SettingsVisitorFeatures />);
  fireEvent.click(screen.getByRole('button', { name: 'Neues Besuchermerkmal' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Neues Besuchermerkmal' }));
  fireEvent.change(dialog.getByLabelText(/Bezeichnung/), { target: { value: 'Weg' } });
  fireEvent.change(dialog.getByLabelText('Erfassungsart'), { target: { value: 'distribution' } });
  fireEvent.change(dialog.getByLabelText(/Antwortmöglichkeiten/), {
    target: { value: ' Bus\nRad ' },
  });
  fireEvent.change(dialog.getByLabelText('Gültig für'), { target: { value: 'event' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Speichern' }));
  expect(state.mutate).toHaveBeenCalledWith(
    {
      name: 'Weg',
      description: '',
      kind: 'distribution',
      options: ['Bus', 'Rad'],
      projectId: null,
      activityType: 'event',
    },
    expect.anything(),
  );
});

it('edits only the hint of an existing definition', async () => {
  render(<SettingsVisitorFeatures />);
  fireEvent.click(screen.getByLabelText('Erstbesuche bearbeiten'));
  const dialog = within(screen.getByRole('dialog', { name: 'Besuchermerkmal bearbeiten' }));
  expect(dialog.getByLabelText(/Bezeichnung/)).toBeDisabled();
  fireEvent.change(dialog.getByLabelText(/Hinweis zur Erfassung/), { target: { value: 'Neu' } });
  fireEvent.click(dialog.getByLabelText('Speichern'));
  expect(state.mutate).toHaveBeenCalledWith({ id: '1', description: 'Neu' }, expect.anything());
  fireEvent.click(dialog.getByLabelText('Abbrechen'));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

it('respects disabled local management', () => {
  state.canCreateOwn = false;
  render(<SettingsVisitorFeatures />);
  expect(screen.getByLabelText('Neues Besuchermerkmal')).toBeDisabled();
  expect(screen.queryByLabelText('Erstbesuche bearbeiten')).toBeNull();
});
