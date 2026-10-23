import { useEffect, useRef, useState } from 'react';
import { challenges } from '../data.js';
import { computeResults } from '../scoring.js';
import { useStored } from '../lib.js';
import { Icon, I, Logo } from '../ui.jsx';

const PLACES = ['Winner', 'Second place', 'Third place'];
const place = (i) => PLACES[i] || `Place ${i + 1}`;

// Closing ceremony: put this on the projector and reveal the top teams from last place to first.
// Space, Enter or the right arrow reveals the next place; the left arrow steps back.
export function Reveal({ back, submissions, scores, weights }) {
  // Same ranking as Judging > Results, including the harsh/lenient judge setting chosen there.
  const [adjust] = useStored('adjustJudges', false);
  const results = computeResults(submissions, scores, { weights, adjust }).filter((r) => r.n > 0);
  const [top, setTop] = useState(3);
  const count = Math.min(top, results.length); // scores may still be loading when this opens
  const [shown, setShown] = useState(0);
  const ref = useRef(null);
  const order = results.slice(0, count).reverse(); // last place first
  const next = () => setShown((n) => Math.min(order.length, n + 1));
  const prev = () => setShown((n) => Math.max(0, n - 1));
  useEffect(() => {
    const on = (e) => {
      if ([' ', 'Enter', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); next(); }
      if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); prev(); }
      if (e.key === 'Escape' && !document.fullscreenElement) back();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  const fullscreen = () => ref.current?.requestFullscreen?.().catch(() => {});
  const latest = shown > 0 ? order[shown - 1] : null;
  const latestPlace = latest ? count - shown : -1;
  return (
    <div className="reveal" ref={ref}>
      <div className="revealTop">
        <button onClick={back} aria-label="Back"><Icon d={I.back} /></button>
        <Logo small />
        <div className="grow" />
        <label>Show top
          <select value={top} onChange={(e) => { setTop(+e.target.value); setShown(0); }}>
            {[1, 3, 5, 10].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <button onClick={fullscreen}>Full screen</button>
      </div>
      {results.length === 0 ? <p className="revealHint">No scored submissions yet.</p> : <>
        <div className="revealStage" aria-live="assertive">
          {latest ? (
            <div key={latest.sub.id} className={`revealCard ${latestPlace === 0 ? 'gold' : ''}`}>
              <small>{place(latestPlace)}</small>
              <h1>{latest.sub.team}</h1>
              <p>{latest.sub.title}</p>
              <span>{challenges.find((c) => String(c.id) === String(latest.sub.category))?.title}</span>
            </div>
          ) : <p className="revealHint">And the results are…</p>}
        </div>
        <ol className="revealList">
          {order.slice(0, Math.max(0, shown - 1)).reverse().map((r) => (
            <li key={r.sub.id}><small>{place(results.indexOf(r))}</small><b>{r.sub.team}</b></li>
          ))}
        </ol>
        <div className="revealNav">
          <button onClick={prev} disabled={shown === 0}>Back</button>
          <button className="primary" onClick={next} disabled={shown === order.length}>
            {shown === order.length ? 'All revealed' : `Reveal ${place(count - shown - 1).toLowerCase()}`}
          </button>
        </div>
      </>}
    </div>
  );
}
