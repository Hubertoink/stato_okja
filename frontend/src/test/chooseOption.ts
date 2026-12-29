import { fireEvent, screen, within } from '@testing-library/react';

export function chooseOption(trigger: HTMLElement, value: string) {
  fireEvent.click(trigger);
  const list = within(screen.getByRole('listbox'));
  const option = list.getAllByRole('option').find((item) => item.dataset.value === value);
  if (!option) throw new Error(`Missing option: ${value}`);
  fireEvent.click(option);
}
