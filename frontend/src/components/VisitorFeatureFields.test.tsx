import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { VisitorCounts } from '@/lib/visitorFeatures';
import { VisitorFeatureFields } from './VisitorFeatureFields';

vi.mock('@/lib/visitorFeatures', async (original) => ({
  ...(await original<typeof import('@/lib/visitorFeatures')>()),
  useVisitorFeatures: () => ({
    isSuccess: true,
    data: [
      {
        id: 'one',
        active: true,
        name: 'Erstbesuche',
        description: 'Nur beim ersten Besuch zählen.',
        kind: 'count',
        options: ['Anzahl'],
      },
      {
        id: 'two',
        active: true,
        name: 'Anreise',
        kind: 'distribution',
        options: ['Bus', 'Rad', 'Zu Fuß'],
      },
      {
        id: 'three',
        active: true,
        name: 'Mitglied',
        kind: 'binary',
        options: ['Ja', 'Nein'],
        projectId: 'club',
      },
      { id: 'old', active: false, name: 'Archiv', kind: 'count', options: ['Anzahl'] },
    ],
  }),
}));

function Editor({
  tapMode = false,
  initial = [],
}: {
  tapMode?: boolean;
  initial?: VisitorCounts[];
}) {
  const [value, onChange] = useState(initial);
  return <VisitorFeatureFields total={3} tapMode={tapMode} value={value} onChange={onChange} />;
}

afterEach(() => {
  vi.useRealTimers();
});

it('shows instructions on demand and distinguishes zero from an unrecorded value', () => {
  render(<Editor />);
  const toggle = screen.getByRole('button', { name: 'Erstbesuche' });
  expect(screen.queryByRole('tooltip')).toBeNull();
  fireEvent.click(toggle);
  const hint = screen.getByRole('tooltip');
  expect(hint).toHaveTextContent('Nur beim ersten Besuch zählen.');
  expect(toggle).toHaveAccessibleDescription('Nur beim ersten Besuch zählen.');
  expect(screen.getByRole('region')).not.toContainElement(hint);
  fireEvent.click(toggle);
  expect(screen.queryByRole('tooltip')).toBeNull();
  const field = screen.getByLabelText('Erstbesuche – Anzahl');
  expect(field).toHaveAccessibleDescription('max. 3');
  expect(field).toHaveValue(null);
  fireEvent.change(field, { target: { value: '0' } });
  expect(field).toHaveValue(0);
  expect(screen.getByLabelText('Zurücksetzen Erstbesuche')).toBeVisible();
  fireEvent.change(field, { target: { value: '' } });
  expect(field).toHaveValue(null);
  expect(screen.queryByLabelText('Zurücksetzen Erstbesuche')).toBeNull();
});

it('limits each distribution to the attendance independently of other features', () => {
  render(<Editor />);
  expect(screen.queryByText('Mitglied')).toBeNull();
  expect(screen.queryByText('Archiv')).toBeNull();
  const bus = screen.getByLabelText('Anreise – Bus');
  const bike = screen.getByLabelText('Anreise – Rad');
  fireEvent.change(bus, { target: { value: '2' } });
  expect(screen.getByText('Keine Angabe 1')).toBeVisible();
  expect(bike).toHaveAttribute('max', '1');
  fireEvent.change(bike, { target: { value: '3' } });
  expect(bike).toHaveValue(1);
  expect(bus).toHaveValue(2);
  expect(screen.getByText('Keine Angabe 0')).toBeVisible();
  const count = screen.getByLabelText('Erstbesuche – Anzahl');
  fireEvent.change(count, { target: { value: '3' } });
  expect(count).toHaveValue(3);
  fireEvent.click(screen.getByLabelText('Zurücksetzen Anreise'));
  expect(bus).toHaveValue(null);
  expect(count).toHaveValue(3);
});

it('caps taps without blocking a long press at the limit', () => {
  vi.useFakeTimers();
  render(<Editor tapMode />);
  const field = screen.getByRole('button', { name: /Erstbesuche – Anzahl/ });
  const press = () => fireEvent.touchStart(field, { touches: [{ clientX: 10, clientY: 10 }] });
  for (let i = 0; i < 4; i++) {
    press();
    fireEvent.touchEnd(field);
  }
  expect(field).toHaveAccessibleName('Erstbesuche – Anzahl: 3');
  expect(screen.getByText('+3')).toBeVisible();
  press();
  act(() => vi.advanceTimersByTime(500));
  fireEvent.touchEnd(field);
  expect(field).toHaveAccessibleName('Erstbesuche – Anzahl: 2');
});

it('retains existing archived values as read-only until explicitly reset', () => {
  render(<Editor initial={[{ featureId: 'old', counts: [2] }]} />);
  expect(screen.getByText('(archiviert)')).toBeVisible();
  expect(screen.queryByLabelText('Archiv – Anzahl')).toBeNull();
  fireEvent.click(screen.getByLabelText('Zurücksetzen Archiv'));
  expect(screen.queryByText('(archiviert)')).toBeNull();
});

it('presents recorded counts and distributions with the unclassified remainder in read-only mode', () => {
  render(<VisitorFeatureFields total={8} value={[
    { featureId: 'one', counts: [0] },
    { featureId: 'two', counts: [1, 2, 1] },
  ]} />);
  expect(screen.getAllByRole('term').map(node => node.textContent)).toEqual(['Erstbesuche', 'Anreise']);
  const [single, distribution] = screen.getAllByRole('definition');
  expect(single).toHaveTextContent('0');
  expect(distribution).toHaveTextContent(/Bus1Rad2Zu Fuß1.*4$/);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
});
