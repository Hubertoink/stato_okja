import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import LegalAdministration from './LegalAdministration';

const importFiles = vi.fn();
vi.mock('@/components/Toast', () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock('@/lib/legalAdministration', () => ({
  useImportLegalContent: () => ({ mutateAsync: importFiles, isPending: false }),
  useLegalContentForImport: () => ({}),
}));

it('shows import actions only while legal documents are selected', async () => {
  render(<LegalAdministration />);
  const button = () => screen.queryByRole('button', { name: 'Ausgewählte Texte importieren' });
  expect(button()).toBeNull();

  const [imprint, , terms] = screen.getAllByLabelText('Datei wählen');
  const file = new File(['# Impressum'], 'imprint.md');
  fireEvent.change(imprint, { target: { files: [file] } });
  expect(button()).toBeEnabled();
  fireEvent.change(terms, { target: { files: [new File(['# AGB'], 'terms.md')] } });
  expect(screen.getByText(/erneut zustimmen/)).toBeVisible();
  fireEvent.change(terms, { target: { files: [] } });
  expect(screen.queryByText(/erneut zustimmen/)).toBeNull();
  expect(button()).toBeEnabled();

  fireEvent.click(button()!);
  expect(importFiles).toHaveBeenCalledWith(expect.objectContaining({ imprint: file }));
  await waitFor(() => expect(button()).toBeNull());
});
