import { useState } from 'react';
import { challenges } from '../data.js';
import { useStored } from '../lib.js';
import { Icon, I, Hero, Header } from '../ui.jsx';

export function Challenges({ back, go }) {
  const [tab, setTab] = useState('All Challenges');
  const [open, setOpen] = useState(null);
  const [mine, setMine] = useStored('challenge', null);
  const list = tab === 'My Challenges' ? challenges.filter((c) => c.id === mine) : challenges;
  return (
    <div className="screen">
      <Header title="Challenges" onBack={back} />
      <Hero className="short"><h3 className="heroLine">Explore. Solve.<br /><em>Make an impact.</em></h3></Hero>
      <div className="sheet up">
        <div className="tabs pills green">{['All Challenges', 'My Challenges'].map((x) => <button key={x} aria-pressed={tab === x} className={tab === x ? 'on' : ''} onClick={() => setTab(x)}>{x}</button>)}</div>
        {list.length === 0 ? (
          <p className="empty">You haven't picked a challenge yet.</p>
        ) : list.map((c) => (
          <div key={c.id} className="chRow" role="button" tabIndex={0} aria-expanded={open === c.id} onClick={() => setOpen(open === c.id ? null : c.id)} onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.currentTarget.click(); } }}>
            <img className="thumb" src={c.img} alt={c.title} loading="lazy" />
            <div className="grow">
              <b>{c.id}. {c.title}</b>
              <p className={open === c.id ? '' : 'clamp'}>{c.body}</p>
              {open === c.id && (
                <button className="btn small" onClick={(e) => { e.stopPropagation(); setMine(c.id); go('submit'); }}>
                  {mine === c.id ? 'Selected — Submit project' : 'Choose this challenge'}
                </button>
              )}
            </div>
            <Icon d={I.chevron} size={18} />
          </div>
        ))}
      </div>
    </div>
  );
}
