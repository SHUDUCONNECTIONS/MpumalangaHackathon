import { describe, expect, it } from 'vitest';
import { countdownLabel, eventIcs, eventPhase, timeLeft } from './eventTime.js';

const ev = { name: 'Test Hack, 2026', place: 'Mpumalanga', start: '2026-12-10T08:00:00+02:00', end: '2026-12-10T19:30:00+02:00', applyUntil: '2026-12-08T23:59:00+02:00', tagline: 'One brief; build it' };
const at = (iso) => new Date(iso).getTime();

describe('eventPhase', () => {
  it('moves from open to closed to live to over', () => {
    expect(eventPhase(ev, at('2026-12-03T12:00:00+02:00'))).toBe('open');
    expect(eventPhase(ev, at('2026-12-09T09:00:00+02:00'))).toBe('closed');
    expect(eventPhase(ev, at('2026-12-10T08:00:00+02:00'))).toBe('live');
    expect(eventPhase(ev, at('2026-12-10T19:30:00+02:00'))).toBe('over');
  });
  it('closes applications when the event starts if no closing date is set', () => {
    const e = { ...ev, applyUntil: '' };
    expect(eventPhase(e, at('2026-12-10T07:59:00+02:00'))).toBe('open');
    expect(eventPhase(e, at('2026-12-10T08:00:00+02:00'))).toBe('live');
  });
});

describe('countdown', () => {
  it('counts whole days, then hours and minutes', () => {
    expect(countdownLabel(ev, at('2026-12-03T08:00:00+02:00'))).toBe('7 days to go');
    expect(countdownLabel(ev, at('2026-12-09T07:00:00+02:00'))).toBe('1 day to go');
    expect(countdownLabel(ev, at('2026-12-10T02:40:00+02:00'))).toBe('5 h 20 min to go');
    expect(countdownLabel(ev, at('2026-12-10T07:59:30+02:00'))).toBe('1 min to go');
    expect(countdownLabel(ev, at('2026-12-10T12:00:00+02:00'))).toBe('Happening now');
  });
  it('never goes below zero', () => {
    expect(timeLeft(ev.start, at('2027-01-01T00:00:00Z')).left).toBe(0);
  });
});

describe('eventIcs', () => {
  const ics = eventIcs(ev, ['08:00 Registration'], 'https://hack.example.org', at('2026-12-01T00:00:00Z'));
  it('is a valid single-event calendar in UTC', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART:20261210T060000Z');
    expect(ics).toContain('DTEND:20261210T173000Z');
    expect(ics).toContain('SUMMARY:Test Hack\\, 2026');
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
  });
  it('folds long lines to 75 bytes', () => {
    ics.split('\r\n').forEach((l) => expect(new TextEncoder().encode(l).length).toBeLessThanOrEqual(75));
  });
});
