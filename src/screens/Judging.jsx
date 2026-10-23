import { FileLink } from '../files.jsx';
import { useState } from 'react';
import { safeHref } from '../safe.js';
import { CRITERIA, MIN_SCORES_TO_ADJUST, computeResults, maxTotal, resultsToCsv } from '../scoring.js';
import { challenges } from '../data.js';
import { useStored, downloadCsv } from '../lib.js';
import { Icon, I, Page } from '../ui.jsx';

export function ScoreCard({ sub, mine, onSave, onDelete, isOrganiser, judges, minJudges }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ impact: mine?.impact ?? 5, innovation: mine?.innovation ?? 5, technical: mine?.technical ?? 5, pitch: mine?.pitch ?? 5, comment: mine?.comment ?? '' });
  const [saved, setSaved] = useState(false);
  const title = challenges.find((c) => String(c.id) === String(sub.category))?.title;
  const short = judges !== undefined && judges < minJudges;
  return (
    <div className="ann scoreCard">
      <div className="grow">
        <span className="chip General">{title}</span>{' '}
        {short && <span className="chip Important">Needs {minJudges - judges} more judge{minJudges - judges === 1 ? '' : 's'}</span>}
        <button type="button" className="linkTitle" aria-expanded={open} onClick={() => setOpen(!open)}><b>{sub.title} <small>— {sub.team}{mine ? ' ✓ scored' : ''}</small></b></button>
        {open && <>
          <p>{sub.desc}</p>
          {sub.demo && <p><a href={safeHref(sub.demo)} target="_blank" rel="noreferrer">Demo</a></p>}
          {sub.repo && <p><a href={safeHref(sub.repo)} target="_blank" rel="noreferrer">Repository</a></p>}
          {sub.file_url && <p><FileLink value={sub.file_url} /></p>}
          {CRITERIA.map(([k, l]) => (
            <label key={k} className="slider">{l}: <b>{v[k]}</b>
              <input type="range" min="1" max="10" value={v[k]} onChange={(e) => { setSaved(false); setV({ ...v, [k]: +e.target.value }); }} />
            </label>
          ))}
          <textarea rows={2} placeholder="Comment (optional)" value={v.comment} onChange={(e) => { setSaved(false); setV({ ...v, comment: e.target.value }); }} />
          <button className="btn small" onClick={async () => { if (await onSave(sub.id, v)) setSaved(true); }}>{saved ? 'Saved ✓' : mine ? 'Update score' : 'Save score'}</button>
          {isOrganiser && <button className="btn small danger" onClick={() => confirm('Delete this submission?') && onDelete(sub.id)}>Delete submission</button>}
        </>}
      </div>
    </div>
  );
}

export function JudgingSetup({ weights, setWeights, minJudges, setMinJudges }) {
  const [w, setW] = useState(weights);
  const [min, setMin] = useState(minJudges);
  const [saved, setSaved] = useState(false);
  const save = async () => { await setWeights(w); await setMinJudges(min); setSaved(true); };
  return (
    <details className="ann judgingSetup">
      <summary><b>Criteria weights &amp; judge cover</b></summary>
      <div className="form">
        {CRITERIA.map(([k, l]) => (
          <label key={k}>{l} weight
            <input type="number" min="0" max="5" step="0.5" value={w[k]} onChange={(e) => { setSaved(false); setW({ ...w, [k]: Math.min(5, Math.max(0, +e.target.value || 0)) }); }} />
          </label>
        ))}
        <label>Judges needed per submission
          <input type="number" min="1" max="10" value={min} onChange={(e) => { setSaved(false); setMin(Math.min(10, Math.max(1, Math.round(+e.target.value) || 1))); }} />
        </label>
        <p className="credit">Each criterion is scored out of 10 and multiplied by its weight. Totals are out of {maxTotal(w)}.</p>
        <button className="btn small" onClick={save}>{saved ? 'Saved ✓' : 'Save'}</button>
      </div>
    </details>
  );
}

export function Judging({ back, user, submissions, scores, saveScore, delSubmission, counts, profiles, weights, setWeights, minJudges, setMinJudges, present }) {
  const isOrganiser = user.role === 'Organiser';
  const [tab, setTab] = useState('Score');
  const [adjust, setAdjust] = useStored('adjustJudges', false);
  const mineBySub = {};
  scores.filter((x) => x.judge_id === user.id).forEach((x) => { mineBySub[x.submission_id] = x; });
  // Judging queue: what I have not scored yet comes first, then whatever has the fewest judges.
  const queue = [...submissions].sort((a, b) => (Boolean(mineBySub[a.id]) - Boolean(mineBySub[b.id])) || ((counts[a.id] ?? 0) - (counts[b.id] ?? 0)));
  const done = submissions.filter((x) => mineBySub[x.id]).length;
  const results = computeResults(submissions, scores, { weights, adjust });
  const short = results.filter((r) => r.n < minJudges);
  const nameOf = Object.fromEntries(profiles.map((p) => [p.id, p.name]));
  const perJudge = {};
  scores.forEach((x) => { perJudge[x.judge_id] = (perJudge[x.judge_id] || 0) + 1; });
  return (
    <Page title="Judging" photo="p4" back={back}>
      {isOrganiser && <div className="tabs pills green">{['Score', 'Results'].map((x) => <button key={x} aria-pressed={tab === x} className={tab === x ? 'on' : ''} onClick={() => setTab(x)}>{x}</button>)}</div>}
      {tab === 'Score' && submissions.length > 0 && <p className="credit">You have scored {done} of {submissions.length}. Submissions you have not scored, and those with the fewest judges, are at the top.</p>}
      {tab === 'Score' && (submissions.length === 0
        ? <p className="empty">No submissions yet.</p>
        : queue.map((sub) => <ScoreCard key={sub.id} sub={sub} mine={mineBySub[sub.id]} judges={counts[sub.id]} minJudges={minJudges} onSave={saveScore} onDelete={delSubmission} isOrganiser={isOrganiser} />))}
      {tab === 'Results' && <>
        <JudgingSetup key={JSON.stringify([weights, minJudges])} weights={weights} setWeights={setWeights} minJudges={minJudges} setMinJudges={setMinJudges} />
        <label className="toggleRow"><input type="checkbox" checked={adjust} onChange={(e) => setAdjust(e.target.checked)} /> Adjust for harsh or lenient judges</label>
        {adjust && <p className="credit">Each judge's scores are shifted so their average matches the average of all scores. Judges with fewer than {MIN_SCORES_TO_ADJUST} scores are not adjusted. Criterion averages below stay as scored.</p>}
        {short.length > 0 && <p className="freezeBanner">{short.length} submission{short.length === 1 ? ' has' : 's have'} fewer than {minJudges} judges: {short.map((r) => r.sub.team).join(', ')}</p>}
        {Object.keys(perJudge).length > 0 && <p className="credit">Scores per judge: {Object.entries(perJudge).map(([j, n]) => `${nameOf[j] || 'Unknown'} ${n}`).join(' · ')}</p>}
        {results.length > 0 && <button className="btn small" onClick={() => downloadCsv('results.csv', resultsToCsv(results))}>Export CSV</button>}
        {results.some((r) => r.n > 0) && <button className="btn small" onClick={present}>Present results</button>}
        {results.length === 0
          ? <p className="empty">No submissions yet.</p>
          : results.map((r, i) => (
            <div key={r.sub.id} className="ann">
              <span className="annIcon General"><Icon d={I.trophy} /></span>
              <div className="grow">
                <b>{i + 1}. {r.sub.title} <small>— {r.sub.team}</small></b>
                <p>Total {r.total.toFixed(1)} / {r.max} · {r.n} judge{r.n === 1 ? '' : 's'}{r.n < minJudges ? ' · below minimum' : ''}</p>
                <small>{CRITERIA.map(([k, l]) => `${l} ${r.avg(k).toFixed(1)}`).join(' · ')}</small>
              </div>
            </div>
          ))}
      </>}
    </Page>
  );
}
