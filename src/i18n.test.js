import { describe, expect, it } from 'vitest';
import { LANGS, STRINGS, translate } from './i18n.jsx';

const vars = (s) => (s.match(/\{\w+\}/g) || []).sort();

describe('translations', () => {
  it('has a dictionary for every listed language', () => {
    LANGS.forEach(([k]) => expect(STRINGS[k], k).toBeTruthy());
  });
  it.each(LANGS.filter(([k]) => k !== 'en'))('%s has every English key with the same placeholders', (k) => {
    Object.entries(STRINGS.en).forEach(([key, en]) => {
      expect(STRINGS[k][key], `${k}: ${key}`).toBeTypeOf('string');
      expect(vars(STRINGS[k][key]), `${k}: ${key}`).toEqual(vars(en));
    });
    expect(Object.keys(STRINGS[k]).filter((key) => !(key in STRINGS.en)), `${k}: keys English does not have`).toEqual([]);
  });
  it('fills placeholders and falls back to English, then to the key', () => {
    expect(translate('en', 'banner.soon', { t: '09:59' })).toBe('Code freeze in 09:59 — submit your final solution now');
    expect(translate('xx', 'nav.home')).toBe('Home');
    expect(translate('af', 'no.such.key')).toBe('no.such.key');
  });
});
