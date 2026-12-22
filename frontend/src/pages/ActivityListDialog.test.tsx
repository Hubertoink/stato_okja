import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import ActivityListDialog, { ActivityActions, ActivityRow } from './ActivityListDialog';

const remove = vi.hoisted(() => vi.fn());
vi.mock('@/lib/activities', () => ({
  useActivity: (id?: string) => ({ data: id && { id, title: 'Training', date: '2026-12-11' } }),
  useRemoveActivity: () => ({ mutate: remove }),
}));
vi.mock('@/components/Toast', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('./ActivityDetailPage', () => ({ ActivitySummary: ({ activity }: { activity: { title: string } }) => <p>{activity.title}</p> }));
vi.mock('./CalendarQuickAddModal', () => ({ default: ({ activity }: { activity: { id: string } }) => <p>Editor {activity.id}</p> }));

it('opens the editor via the icon on the information dialog', () => {
  const onEdit = vi.fn();
  const view = (mode: 'info' | 'edit') =>
    <ActivityListDialog selection={{ id: 'a1', mode }} onEdit={onEdit} onClose={vi.fn()} />;
  const { rerender } = render(view('info'));
  expect(screen.getByText('Training')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'actions.edit' })).toHaveAttribute('title', 'actions.edit');
  fireEvent.click(screen.getByRole('button', { name: 'actions.edit' }));
  expect(onEdit).not.toHaveBeenCalled();
  fireEvent.popState(window, { state: {} });
  expect(onEdit).toHaveBeenCalledOnce();
  rerender(view('edit'));
  expect(screen.getByText('Editor a1')).toBeInTheDocument();
});

it('removes only the selected activity after confirmation', async () => {
  render(<ActivityListDialog selection={{ id: 'a1', mode: 'delete', label: 'Training · 11.12.26' }} onEdit={vi.fn()} onClose={vi.fn()} />);
  expect(screen.getByText('Training · 11.12.26')).toBeInTheDocument();
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'quickAdd.delete' }));
  await waitFor(() => expect(remove).toHaveBeenCalledWith('a1', expect.any(Object)));
});

it.each(['info', 'edit', 'delete'])('keeps the %s menu action separate from the row click', mode => {
  const onOpen = vi.fn();
  const onSelect = vi.fn();
  render(
    <table><tbody><ActivityRow onOpen={onOpen}>
      <td>Training</td>
      <td><ActivityActions id="a1" label="Training" onSelect={onSelect} /></td>
    </ActivityRow></tbody></table>,
  );
  fireEvent.click(screen.getByText('Training'));
  expect(onOpen).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: 'actions.menu' }));
  fireEvent.click(screen.getByRole('button', { name: mode === 'delete' ? 'quickAdd.delete' : 'actions.' + mode }));
  expect(onOpen).toHaveBeenCalledOnce();
  expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'a1', mode }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
