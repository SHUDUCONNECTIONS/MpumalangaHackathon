import { useState } from 'react';
import { Page } from '../ui.jsx';

const KINDS = [['seeking', 'People looking for a team'], ['recruiting', 'Teams looking for people']];

// Solo hackers and short-handed teams find each other here. Moving team needs the other team's code,
// so the database checks it the same way it does at sign-up.
export function TeamFinder({ back, user, posts, members, save, remove, switchTeam }) {
  const hacker = user.role === 'Hackers';
  const mine = posts.find((p) => p.user_id === user.id);
  const [tab, setTab] = useState('seeking');
  const [f, setF] = useState({ kind: mine?.kind || 'seeking', skills: mine?.skills || '', note: mine?.note || '' });
  const [join, setJoin] = useState({ team: '', code: '' });
  const [busy, setBusy] = useState(false);
  const size = (team) => members.filter((m) => m.team === team && m.role === 'Hackers').length;
  const list = posts.filter((p) => p.kind === tab);
  const run = async (e, fn) => { e.preventDefault(); setBusy(true); await fn(); setBusy(false); };
  return (
    <Page title="Team Finder" photo="p8" back={back}>
      <p className="credit">Post what you can do or who your team needs, then find each other on the hack floor or in General chat.</p>
      <div className="tabs pills green">
        {KINDS.map(([k, l]) => <button key={k} aria-pressed={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l} ({posts.filter((p) => p.kind === k).length})</button>)}
      </div>
      {list.length === 0 && <p className="empty">Nobody has posted here yet.</p>}
      {list.map((p) => (
        <div key={p.id} className="ann">
          <div className="grow">
            <span className="chip General">{p.team} · {size(p.team)} member{size(p.team) === 1 ? '' : 's'}</span>
            <b>{p.name}{p.user_id === user.id ? ' (you)' : ''}</b>
            {p.skills && <p><small>{p.kind === 'seeking' ? 'Brings: ' : 'Needs: '}</small>{p.skills}</p>}
            {p.note && <p>{p.note}</p>}
            {(p.user_id === user.id || user.role === 'Organiser') && <button className="btn small danger" onClick={() => remove(p.id)}>Remove post</button>}
          </div>
        </div>
      ))}
      {hacker && <>
        {/* Show the list the post went into, so it appears straight away. */}
        <form className="form" onSubmit={(e) => run(e, async () => { await save(f); setTab(f.kind); })}>
          <h3 className="pageTitle">{mine ? 'Your post' : 'Add a post'}</h3>
          <label>I am…
            <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
              <option value="seeking">Looking for a team</option>
              <option value="recruiting">Looking for people to join {user.team}</option>
            </select>
          </label>
          <label>{f.kind === 'seeking' ? 'What I bring' : 'Who we need'}
            <input maxLength={200} value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} placeholder={f.kind === 'seeking' ? 'e.g. React, UX design, isiZulu' : 'e.g. a designer and someone who knows tourism'} />
          </label>
          <label>Anything else
            <textarea rows={2} maxLength={300} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. I'm at table 4 with a blue laptop" />
          </label>
          <button className="btn small" disabled={busy || !(f.skills.trim() || f.note.trim())}>{mine ? 'Update post' : 'Post'}</button>
        </form>
        <form className="form" onSubmit={(e) => run(e, () => switchTeam(join.team.trim(), join.code))}>
          <h3 className="pageTitle">Move to another team</h3>
          <p className="credit">You are in <b>{user.team}</b>. Ask the other team for their name and team code. A new name starts a new team, with the code you choose.</p>
          <label>Team name<input required maxLength={60} value={join.team} onChange={(e) => setJoin({ ...join, team: e.target.value })} /></label>
          <label>Team code<input required type="password" minLength={4} value={join.code} onChange={(e) => setJoin({ ...join, code: e.target.value })} /></label>
          <button className="btn small" disabled={busy || !join.team.trim() || join.code.length < 4}>Move team</button>
        </form>
      </>}
    </Page>
  );
}
