import { describe, expect, it } from 'vitest';
import { computeResults, resultsToCsv, formatStamp } from './scoring.js';

const subs = [{ id: 1, team: 'A', title: 'One' }, { id: 2, team: 'B', title: 'Two, "quoted"' }];
const sc = (submission_id, v) => ({ submission_id, impact: v, innovation: v, technical: v, pitch: v });

describe('computeResults', () => {
  it('averages across judges and ranks by total', () => {
    const r = computeResults(subs, [sc(1, 4), sc(1, 8), sc(2, 9)]);
    expect(r[0].sub.id).toBe(2);
    expect(r[0].total).toBe(36);
    expect(r[1].n).toBe(2);
    expect(r[1].total).toBe(24);
  });
  it('puts unscored submissions last with zero', () => {
    const r = computeResults(subs, [sc(2, 5)]);
    expect(r[1].sub.id).toBe(1);
    expect(r[1].total).toBe(0);
  });
});

describe('resultsToCsv', () => {
  it('escapes quotes and includes a header', () => {
    const csv = resultsToCsv(computeResults(subs, [sc(2, 5)]));
    expect(csv.split('\n')[0]).toContain('"Total"');
    expect(csv).toContain('Two, ""quoted""');
  });
});

describe('formatStamp', () => {
  it('shows only time for today', () => {
    const now = new Date(2026, 9, 16, 12, 0);
    expect(formatStamp(new Date(2026, 9, 16, 9, 5).toISOString(), now)).toBe('09:05');
  });
  it('includes the date for other days', () => {
    const now = new Date(2026, 9, 17, 12, 0);
    expect(formatStamp(new Date(2026, 9, 16, 9, 5).toISOString(), now)).toBe('16/10 09:05');
  });
});

describe('weights and judge strictness', () => {
  const s = (submission_id, judge_id, v) => ({ submission_id, judge_id, impact: v, innovation: v, technical: v, pitch: v });
  it('applies criterion weights and reports the maximum', () => {
    const row = { submission_id: 1, judge_id: 'a', impact: 10, innovation: 0, technical: 0, pitch: 0 };
    const r = computeResults(subs, [row], { weights: { impact: 2, innovation: 1, technical: 1, pitch: 0 } });
    expect(r[0].total).toBe(20);
    expect(r[0].max).toBe(40);
  });
  it('removes a harsh judge bias when adjusting', () => {
    const four = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];
    // Judge h scores everything 3 points lower than lenient judge l. Team 3 is seen only by h.
    const scores = [s(1, 'l', 8), s(2, 'l', 7), s(4, 'l', 7), s(1, 'h', 5), s(2, 'h', 4), s(4, 'h', 4), s(3, 'h', 6)];
    expect(computeResults(four, scores)[0].sub.id).toBe(1);
    expect(computeResults(four, scores, { adjust: true })[0].sub.id).toBe(3);
  });
  it('leaves judges with too few scores unadjusted', () => {
    const scores = [s(1, 'x', 2), s(2, 'y', 9)];
    const r = computeResults(subs, scores, { adjust: true });
    expect(r.find((x) => x.sub.id === 1).total).toBe(8);
  });
});
