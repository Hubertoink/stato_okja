import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import LanguageSelect from '@/components/LanguageSelect';
import i18n, { setPreferredLocale } from './index';
import { autoT } from './auto';
import { LOCALE_STORAGE_KEY } from './locales';

describe('language switching', () => {
  it('updates React, persisted preferences and translated placeholders in both directions', async () => {
    render(<LanguageSelect />);
    expect(screen.getByRole('combobox', { name: 'Sprache' })).toHaveValue('de');

    await act(() => setPreferredLocale('en'));
    expect(screen.getByRole('combobox', { name: 'Language' })).toHaveValue('en');
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');
    expect(autoT('ui_892ed2e65fe7', { value0: '12/12' })).toBe('Activities on 12/12');

    await act(() => setPreferredLocale('de'));
    expect(screen.getByRole('combobox', { name: 'Sprache' })).toHaveValue('de');
    expect(document.documentElement.lang).toBe('de');
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('de');
    expect(autoT('ui_892ed2e65fe7', { value0: '12.12.' })).toBe('Aktivitäten am 12.12.');
  });

  it.each(['dashboard:clockSuffix', 'activities:detail.clockSuffix'])(
    'preserves the intentionally empty English translation of %s',
    (key) => {
      expect(i18n.t(key, { lng: 'de' })).toBe('Uhr');
      expect(i18n.t(key, { lng: 'en' })).toBe('');
    },
  );
});
