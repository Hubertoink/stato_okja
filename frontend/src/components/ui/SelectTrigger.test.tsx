import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Field';
import { ResponsiveFilterPanel } from './ResponsiveFilterPanel';
import { useEditorShortcuts } from '@/lib/useEditorShortcuts';

function Example({ onClose }: { onClose: () => void }) {
  const [value, setValue] = useState('team');
  useEditorShortcuts({ onClose });
  return (
    <form aria-label="Logbuch">
      <label>
        Sichtbarkeit
        <Select name="visibility" value={value} onChange={(event) => setValue(event.target.value)}>
          <option value="team">Ganzes Team</option>
          <option value="other" disabled>
            Andere
          </option>
          <option value="admins">Nur Admins</option>
        </Select>
      </label>
    </form>
  );
}

describe('StatO selection', () => {
  it('keeps focus in the editor and commits only enabled values', () => {
    const onClose = vi.fn();
    render(<Example onClose={onClose} />);
    const trigger = screen.getByRole('combobox', { name: 'Sichtbarkeit' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('option', { name: 'Andere' }));
    expect(trigger).toHaveValue('team');
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(trigger).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Nur Admins' }).id,
    );
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveTextContent('Ganzes Team');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(trigger, { key: 'n' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(trigger).toHaveTextContent('Nur Admins');
    expect(new FormData(screen.getByRole('form') as HTMLFormElement).get('visibility')).toBe(
      'admins',
    );
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps a filter containing a portalled list open when choosing an option', () => {
    const onClose = vi.fn();
    render(
      <ResponsiveFilterPanel open title="Filter" onClose={onClose}>
        <Example onClose={onClose} />
      </ResponsiveFilterPanel>,
    );
    const trigger = screen.getByRole('combobox');
    fireEvent.click(trigger);
    const option = screen.getByRole('option', { name: 'Nur Admins' });
    fireEvent.pointerDown(option);
    fireEvent.click(option);
    expect(trigger).toHaveTextContent('Nur Admins');
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
