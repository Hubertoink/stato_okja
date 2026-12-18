import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { CategoryChips } from './CategoryChips';

const categories = Array.from({ length: 14 }, (_, index) => ({ id: String(index), name: 'Kategorie ' + index }));

it('keeps the selection visible and limits a long list to ten chips until expanded', () => {
  const toggle = vi.fn();
  render(<CategoryChips categories={categories} selectedIds={['13']} onToggle={toggle} />);
  expect(screen.getAllByRole('button', { name: /Kategorie/ })).toHaveLength(10);
  expect(screen.getByRole('button', { name: 'Kategorie 13' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: '4 weitere anzeigen' }));
  fireEvent.click(screen.getByRole('button', { name: 'Kategorie 10' }));
  expect(toggle).toHaveBeenCalledWith('10');
  fireEvent.click(screen.getByRole('button', { name: 'Weniger anzeigen' }));
  expect(screen.queryByRole('button', { name: 'Kategorie 10' })).toBeNull();
});

it('does not offer a toggle for ten or fewer categories', () => {
  render(<CategoryChips categories={categories.slice(0, 10)} onToggle={vi.fn()} />);
  expect(screen.getAllByRole('button')).toHaveLength(10);
  expect(screen.queryByRole('button', { expanded: false })).toBeNull();
});
