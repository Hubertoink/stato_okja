import { trimFilenameSeparators } from './filename';

describe('filename separators', () => {
  it('preserves internal separators and removes only outside runs', () => {
    expect(trimFilenameSeparators('--report--2026.pdf--')).toBe('report--2026.pdf');
    expect(trimFilenameSeparators('-'.repeat(65536))).toBe('');
    expect(trimFilenameSeparators('a' + '-'.repeat(65536) + 'b')).toHaveLength(65538);
  });
});
