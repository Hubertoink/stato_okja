import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AssignOrgModal from './AssignOrgModal';
import { fetchUserMemberships } from '@/lib/users';

vi.mock('@/lib/auth', () => ({ useAuth: () => ({ user: { id: 'root', role: 'superadmin' } }) }));
vi.mock('@/lib/orgs', () => ({
  listOrgs: async () => ['Nord', 'West', 'Ost', 'Süd'].map(name => ({ name, id: name })),
}));
vi.mock('@/lib/users', () => ({ fetchUserMemberships: vi.fn() }));

describe('organisation access management', () => {
  it('only submits changes, with a separate role for each organisation', async () => {
    vi.mocked(fetchUserMemberships).mockResolvedValueOnce([
      { orgId: 'Nord', orgName: 'Nord', status: 'active', role: 'editor' },
      { orgId: 'West', orgName: 'West', status: 'active', role: 'user' },
      { orgId: 'Ost', orgName: 'Ost', status: 'disabled', role: 'org_admin' },
      { orgId: 'Süd', orgName: 'Süd', status: 'active', role: 'user' },
    ]);
    const onAssign = vi.fn().mockResolvedValue(undefined);
    render(<AssignOrgModal open userId="m" userName="Mara" currentOrgId="Nord"
      onClose={vi.fn()} onAssign={onAssign} onRemoveMembership={vi.fn()} />);
    expect(await screen.findByLabelText('Rolle für Nord')).toBeDisabled();
    expect(screen.queryByLabelText('Zugang zu Nord entfernen')).toBeNull();
    const save = screen.getByRole('button', { name: 'Zugänge speichern' });
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Rolle für West'), { target: { value: 'org_admin' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /Ost/ }));
    expect(screen.getByLabelText('Rolle für Ost')).toHaveValue('user');
    fireEvent.change(screen.getByLabelText('Rolle für Ost'), { target: { value: 'editor' } });
    fireEvent.click(save);
    expect(onAssign).toHaveBeenCalledExactlyOnceWith([
      { orgId: 'West', role: 'org_admin' },
      { orgId: 'Ost', role: 'editor' },
    ]);
  });

  it('does not present a failed membership lookup as an empty list', async () => {
    vi.mocked(fetchUserMemberships).mockRejectedValueOnce(new Error('offline'));
    render(<AssignOrgModal open userId="m" userName="Mara" onClose={vi.fn()} onAssign={vi.fn()} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('konnten nicht geladen werden');
    expect(screen.queryByRole('button', { name: 'Zugänge speichern' })).toBeNull();
  });
});
