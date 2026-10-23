import { useState } from 'react';
import { pad, useCountdown } from '../lib.js';
import { Icon, I, Hero, Logo, Header } from '../ui.jsx';

export function Timer({ deadline, setDeadline, isOrganiser, back }) {
  const t = useCountdown(deadline);
  const [exact, setExact] = useState('');
  const total = 12 * 3600;
  const pct = Math.min(1, t.left / total);
  const R = 90, C = 2 * Math.PI * R;
  const rem = t.isSet ? new Date(deadline - 10 * 60 * 1000) : null;
  return (
    <div className="screen dark">
      <Header title="" onBack={back} />
      <Hero className="timerHero">
        <Logo small />
        <h1 className="freeze">Code Freeze</h1>
        <p className="center">{t.isSet ? 'Submit your final solution before time runs out.' : 'The organisers have not started the timer yet.'}</p>
      </Hero>
      <div className={`ringWrap ${t.isSet && t.left > 0 && t.left <= 600 ? 'soon' : ''}`}>
        <svg width="230" height="230" viewBox="0 0 230 230">
          <circle cx="115" cy="115" r={R} stroke="#123f33" strokeWidth="14" fill="none" />
          <circle cx="115" cy="115" r={R} stroke="#1fd17f" strokeWidth="14" fill="none" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - pct)} transform="rotate(-90 115 115)" />
        </svg>
        <div className="ringText"><b>{t.h}:{t.m}:{t.s}</b><small>Hours&nbsp;&nbsp;&nbsp;Minutes&nbsp;&nbsp;&nbsp;Seconds</small></div>
      </div>
      <div className="reminder">
        <Icon d={I.bell} />
        <div className="grow"><small>Next reminder</small><b>10 minutes before</b></div>
        <b>{rem ? `${pad(rem.getHours())}:${pad(rem.getMinutes())}` : '—'}</b>
      </div>
      <div className="alertBar">The timer is controlled by the organisers and applies to all teams.</div>
      {isOrganiser && (
        <div className="orgCtl">
          <small>Organiser controls</small>
          <div>
            <button onClick={() => setDeadline((deadline ?? Date.now()) - 15 * 60000)}>−15 min</button>
            <button onClick={() => setDeadline((deadline ?? Date.now()) + 15 * 60000)}>+15 min</button>
            <button onClick={() => setDeadline(Date.now() + 8 * 3600000)}>Set 8h</button>
          </div>
          <label className="exact">Exact time
            <input type="datetime-local" value={exact} onChange={(e) => setExact(e.target.value)} />
          </label>
          <div>
            <button disabled={!exact} onClick={() => { setDeadline(new Date(exact).getTime()); setExact(''); }}>Set exact time</button>
            <button onClick={() => confirm('Clear the timer?') && setDeadline(null)}>Clear</button>
          </div>
        </div>
      )}
    </div>
  );
}
