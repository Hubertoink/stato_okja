import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import ActivityListDialog from './ActivityListDialog';

const remove = vi.hoisted(() => vi.fn());
vi.mock('@/lib/activities', () => ({
  useActivity: (id?: string) => ({ data: id && { id, title: 'Training', date: '2026-12-11' } }),
  useRemoveActivity: () => ({ mutate: remove }),
}));
vi.mock('@/components/Toast', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('./ActivityDetailPage', () => ({ ActivitySummary: ({ activity }: { activity: { title: string } }) => <p>{activity.title}</p> }));
vi.mock('./CalendarQuickAddModal', () => ({ default: ({ activity }: { activity: { id: string } }) => <p>Editor {activity.id}</p> }));

it('only offers a transition to editing from the row preview', () => {
  const onEdit = vi.fn();
  const view = (mode: 'detail' | 'info' | 'edit') =>
    <ActivityListDialog selection={{ id: 'a1', mode }} onEdit={onEdit} onClose={vi.fn()} />;
  const { rerender } = render(view('info'));
  expect(screen.getByText('Training')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'actions.edit' })).not.toBeInTheDocument();
  rerender(view('detail'));
  fireEvent.click(screen.getByRole('button', { name: 'actions.edit' }));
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
