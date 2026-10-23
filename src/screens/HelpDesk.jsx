import { useEffect, useState } from 'react';
import { supabase } from '../backend.js';
import { ago } from '../lib.js';
import { Icon, I, Page } from '../ui.jsx';

export const HELP_TOPICS = ['Technical', 'Design', 'Pitch', 'Tourism', 'Other'];
export const HELP_STATUS = { open: 'Waiting for a mentor', claimed: 'Mentor on the way', done: 'Done', cancelled: 'Cancelled' };


export function HelpCard({ r, children, showTeam }) {
  return (
    <div className={`ann ${r.status === 'open' ? 'urgent' : ''}`}>
      <span className="annIcon General"><Icon d={I.help} /></span>
      <div className="grow">
        <span className="chip General">{r.topic}</span>{' '}<span className={`chip ${r.status === 'open' ? 'Important' : 'Schedule'}`}>{HELP_STATUS[r.status]}</span>
        <b>{showTeam ? `${r.team}${r.location ? ` · ${r.location}` : ''}` : r.details}</b>
        {showTeam && <p>{r.details}</p>}
        <small>Asked by {r.by_name} {ago(r.created_at)}{r.mentor_name ? ` · ${r.mentor_name}` : ''}</small>
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}

export function HelpDesk({ back, user, rows, ask, act, go }) {
  const isHacker = user.role === 'Hackers';
  const mentor = user.role === 'Mentor' || user.role === 'Organiser';
  const [tab, setTab] = useState(isHacker ? 'Ask' : 'Queue');
  const [f, setF] = useState({ topic: 'Technical', details: '', location: '' });
  const [busy, setBusy] = useState(false);
  const live = (r) => r.status === 'open' || r.status === 'claimed';
  const mine = rows.filter((r) => r.team === user.team).reverse();
  const current = mine.find(live);
  const open = rows.filter((r) => r.status === 'open');
  const claimedByMe = rows.filter((r) => r.status === 'claimed' && r.mentor_id === user.id);
  const others = rows.filter((r) => r.status === 'claimed' && r.mentor_id !== user.id);
  const closed = rows.filter((r) => !live(r)).reverse().slice(0, 30);
  // Hackers cannot see other teams' requests, so the queue size comes from the database.
  const [queue, setQueue] = useState({ waiting: open.length, ahead: 0 });
  useEffect(() => {
    if (!isHacker) return undefined;
    const load = async () => { const { data } = await supabase.rpc('help_queue'); if (data?.[0]) setQueue(data[0]); };
    load();
    const id = setInterval(load, 20000);
    return () => clearInterval(id);
  }, [isHacker, rows]);
  const waiting = isHacker ? queue.waiting : open.length;
  const position = current?.status === 'open' ? queue.ahead + 1 : 0;
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    if (await ask(f)) setF({ ...f, details: '' });
    setBusy(false);
  };
  const tabs = isHacker ? ['Ask'] : ['Queue', 'History'];
  return (
    <Page title="Mentor Help" photo="p3" back={back}>
      {tabs.length > 1 && <div className="tabs pills green">{tabs.map((x) => <button key={x} aria-pressed={tab === x} className={tab === x ? 'on' : ''} onClick={() => setTab(x)}>{x}</button>)}</div>}
      {tab === 'Ask' && (current
        ? <HelpCard r={current}>
            {position > 0 && <p>You are number {position} in the queue.</p>}
            <button className="btn small danger" onClick={() => confirm('Cancel this request?') && act(current.id, 'cancel')}>Cancel request</button>
          </HelpCard>
        : <form className="form" onSubmit={submit}>
            <p className="credit">A mentor will come to your table. Your team can have one request open at a time. {waiting} team{waiting === 1 ? ' is' : 's are'} waiting.</p>
            <label>What do you need help with?
              <select value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>{HELP_TOPICS.map((x) => <option key={x}>{x}</option>)}</select>
            </label>
            <label>Describe the problem
              <textarea required rows={3} maxLength={500} value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} placeholder="e.g. Our map API key keeps being rejected" />
            </label>
            <label>Where are you sitting?
              <input maxLength={60} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} placeholder="e.g. Table 12" />
            </label>
            <button className="btn" disabled={busy || !f.details.trim()}>Ask for a mentor</button>
          </form>)}
      {tab === 'Ask' && mine.filter((r) => !live(r)).length > 0 && <h3 className="pageTitle">Earlier requests</h3>}
      {tab === 'Ask' && mine.filter((r) => !live(r)).map((r) => <HelpCard key={r.id} r={r} />)}
      {tab === 'Ask' && <button className="btn small" onClick={() => go('chat:mentors')}>Or message the Mentors channel</button>}
      {tab === 'Queue' && <>
        {claimedByMe.length > 0 && <h3 className="pageTitle">You are helping</h3>}
        {claimedByMe.map((r) => (
          <HelpCard key={r.id} r={r} showTeam>
            <button className="btn small" onClick={() => act(r.id, 'done')}>Mark done</button>
            <button className="btn small danger" onClick={() => act(r.id, 'release')}>Hand back to queue</button>
          </HelpCard>
        ))}
        <h3 className="pageTitle">Waiting ({open.length})</h3>
        {open.length === 0 && <p className="empty">Nobody is waiting right now.</p>}
        {open.map((r) => (
          <HelpCard key={r.id} r={r} showTeam>{mentor && <button className="btn small" onClick={() => act(r.id, 'claim')}>I'll take it</button>}</HelpCard>
        ))}
        {others.length > 0 && <h3 className="pageTitle">Being helped</h3>}
        {others.map((r) => (
          <HelpCard key={r.id} r={r} showTeam>{user.role === 'Organiser' && <button className="btn small danger" onClick={() => act(r.id, 'release')}>Hand back to queue</button>}</HelpCard>
        ))}
      </>}
      {tab === 'History' && (closed.length === 0 ? <p className="empty">No finished requests yet.</p> : closed.map((r) => <HelpCard key={r.id} r={r} showTeam />))}
    </Page>
  );
}
