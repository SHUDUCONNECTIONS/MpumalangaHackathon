import { describe, expect, it } from 'vitest';
import { applicationsCsv, validAge } from './applications.js';

describe('validAge', () => {
  it('accepts any realistic age: there is no age limit', () => {
    ['16', '18', '21', '45', '70', 19].forEach((v) => expect(validAge(v)).toBe(true));
  });
  it('rejects blanks, typos and non-numbers', () => {
    ['', '0', '9', '101', '2o', '-5', '21.5', ' 21'].forEach((v) => expect(validAge(v)).toBe(false));
  });
});

describe('applicationsCsv', () => {
  const profiles = [
    { id: 'b', name: 'Bo', team: 'Zebra', status: 'approved' },
    { id: 'a', name: 'Ann "A"', team: 'Alpha', status: 'pending' },
    { id: 's', name: 'Staff', team: 'Crew', status: 'approved' }, // no application: left out
  ];
  const apps = [
    { id: 'a', age: 20, email: 'a@x.co', phone: '+27 82 000 0000', organisation: 'UMP', skills: '', motivation: '=HYPERLINK("x")', note: '', created_at: '2026-11-01T10:00:00Z' },
    { id: 'b', age: null, email: 'b@x.co', phone: '', organisation: 'TUT', skills: 'React', motivation: 'Maps', note: '', created_at: '2026-11-02T10:00:00Z' },
  ];
  const lines = applicationsCsv(profiles, apps).split('\n');
  it('has a header with age and one row per application, sorted by team', () => {
    expect(lines[0]).toContain('"Age"');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toMatch(/^"Alpha","Ann ""A""","Pending","20"/);
    expect(lines[2]).toMatch(/^"Zebra","Bo","Accepted",""/);
  });
  it('stops spreadsheet formulas', () => {
    expect(lines[1]).toContain('"\'=HYPERLINK(""x"")"');
    expect(lines[1]).toContain('"\'+27 82 000 0000"');
  });
});
