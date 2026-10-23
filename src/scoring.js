export const CRITERIA = [['impact', 'Impact'], ['innovation', 'Innovation'], ['technical', 'Technical quality'], ['pitch', 'Pitch']];
export const DEFAULT_WEIGHTS = Object.fromEntries(CRITERIA.map(([k]) => [k, 1]));
// A judge needs this many scores before their strictness can be measured.
export const MIN_SCORES_TO_ADJUST = 3;

const weightOf = (weights, k) => {
  const w = Number(weights?.[k]);
  return Number.isFinite(w) && w >= 0 ? w : 1;
};
// Weighted total of one score row (each criterion is out of 10).
export const weighted = (row, weights) => CRITERIA.reduce((t, [k]) => t + weightOf(weights, k) * row[k], 0);
export const maxTotal = (weights) => CRITERIA.reduce((t, [k]) => t + weightOf(weights, k) * 10, 0);
const mean = (xs) => xs.reduce((t, x) => t + x, 0) / xs.length;

// Rank submissions by their average weighted total across judges.
// With `adjust`, each judge's scores are shifted so their average matches the average of all scores,
// so a team is not punished for drawing a harsh judge (or helped by a lenient one).
// Judges with fewer than MIN_SCORES_TO_ADJUST scores are left as they are.
export function computeResults(submissions, scores, { weights = DEFAULT_WEIGHTS, adjust = false } = {}) {
  const max = maxTotal(weights);
  const totals = scores.map((r) => weighted(r, weights));
  const shift = {};
  if (adjust && scores.length) {
    const overall = mean(totals);
    const byJudge = {};
    scores.forEach((r, i) => { (byJudge[r.judge_id] ||= []).push(totals[i]); });
    Object.entries(byJudge).forEach(([j, xs]) => { shift[j] = xs.length >= MIN_SCORES_TO_ADJUST ? overall - mean(xs) : 0; });
  }
  return submissions.map((sub) => {
    const idx = [];
    scores.forEach((r, i) => { if (r.submission_id === sub.id) idx.push(i); });
    const rows = idx.map((i) => scores[i]);
    const avg = (k) => (rows.length ? mean(rows.map((r) => r[k])) : 0);
    const total = idx.length ? mean(idx.map((i) => Math.min(max, Math.max(0, totals[i] + (shift[scores[i].judge_id] || 0))))) : 0;
    return { sub, n: rows.length, total, avg, max };
  }).sort((a, b) => b.total - a.total);
}

const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
export function resultsToCsv(results) {
  const head = ['Rank', 'Team', 'Title', 'Judges', ...CRITERIA.map(([, l]) => l), 'Total', 'Out of'];
  const rows = results.map((r, i) => [i + 1, r.sub.team, r.sub.title, r.n, ...CRITERIA.map(([k]) => r.avg(k).toFixed(2)), r.total.toFixed(2), r.max]);
  return [head, ...rows].map((r) => r.map(esc).join(',')).join('\n');
}

const pad = (n) => String(n).padStart(2, '0');
// "14:05" for today, "16/10 14:05" otherwise.
export function formatStamp(iso, now = new Date()) {
  const d = new Date(iso);
  const t = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return d.toDateString() === now.toDateString() ? t : `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${t}`;
}
