import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { PROJECT_TEMPLATES } from '@/lib/projectTemplates';
import MobileProjectMedia from './MobileProjectMedia';

vi.mock('@/components/ProtectedImage', () => ({ default: () => null }));

it('selects only the image from a project template and allows replacing it with a local file', () => {
  const props = {
    color: '#2563eb',
    busy: false,
    onColor: vi.fn(),
    onImage: vi.fn(),
    onRemove: vi.fn(),
  };
  const page = render(<MobileProjectMedia {...props} />);
  fireEvent.click(screen.getByRole('button', { name: /Bild auswählen/ }));
  const motif = PROJECT_TEMPLATES[0];
  fireEvent.click(screen.getByRole('button', { name: motif.label }));
  expect(props.onImage).toHaveBeenCalledWith(motif.image);
  expect(props.onColor).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  page.rerender(<MobileProjectMedia {...props} image="/uploads/example.jpg" />);
  fireEvent.click(screen.getByRole('button', { name: 'Bild ändern' }));
  const file = new File(['image'], 'example.jpg', { type: 'image/jpeg' });
  fireEvent.change(screen.getByLabelText('Vom Gerät auswählen'), { target: { files: [file] } });
  expect(props.onImage).toHaveBeenLastCalledWith(file);
  fireEvent.click(screen.getByRole('button', { name: 'Entfernen' }));
  expect(props.onRemove).toHaveBeenCalledOnce();
});
