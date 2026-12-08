import { useEffect, useState } from 'react';
import { supabase } from '../backend.js';
import { downloadCsv } from '../lib.js';
import { applicationsCsv } from '../applications.js';
import { Hero, Logo, Page } from '../ui.jsx';

// Shown to hackers until an organiser approves them.
export function ApplicationStatus({ user, refresh }) {
  const rejected = user.status === 'rejected';
  const [note, setNote] = useState('');
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    if (rejected) supabase.from('applications').select('note').eq('id', user.id).maybeSingle().then(({ data }) => setNote(data?.note || ''));
  }, [rejected, user.id]);
  const check = async () => { setChecking(true); await refresh(); setChecking(false); };
  const erase = async () => {
    if (!confirm(rejected ? 'Delete your details permanently?' : 'Withdraw your application and delete your details?')) return;
    const { error } = await supabase.rpc('delete_my_data');
    if (error) alert(error.message); else { await supabase.auth.signOut(); localStorage.clear(); location.reload(); }
  };
  return (
    <div className="screen auth">
      <Hero className="tall"><Logo /><h1 className="homeTitle">{rejected ? 'Application not accepted' : 'Application received'}</h1><p className="tag">{rejected ? 'Thank you for your interest' : 'Waiting for the organisers'}</p></Hero>
      <div className="form pull">
        <div className="card">
          {rejected ? <>
            <p className="empty">Thank you for applying, {user.name}. Unfortunately the organisers could not offer you a place this time.</p>
            {note && <div className="review"><p><small>Note from the organisers</small>{note}</p></div>}
          </> : <>
            <p className="empty">Thanks, {user.name}. The organisers will review your application for <b>{user.team}</b>. This page updates by itself once they decide.</p>
            <small className="finePrint">You can close this page. Come back any time on any device and sign in with your email and password.</small>
            <button className="btn" disabled={checking} onClick={check}>{checking ? 'Checking…' : 'Check again'}</button>
          </>}
          <button className="btn danger" onClick={erase}>{rejected ? 'Delete my details' : 'Withdraw application'}</button>
        </div>
      </div>
    </div>
  );
}

// One card per team: everyone in it is accepted or rejected together.
export function Applications({ back, profiles, apps, review, reviewTeam, limit }) {
  const [tab, setTab] = useState('pending');
  const byId = Object.fromEntries(apps.map((a) => [a.id, a]));
  const grouped = {};
  profiles.filter((p) => byId[p.id]).forEach((p) => { (grouped[p.team] ||= []).push(p); });
  const teams = Object.entries(grouped).map(([name, members]) => {
    members.sort((a, b) => new Date(byId[a.id].created_at) - new Date(byId[b.id].created_at));
    const has = (s) => members.some((m) => m.status === s);
    return { name, members, status: has('pending') ? 'pending' : has('approved') ? 'approved' : 'rejected', needs: members.filter((m) => m.status !== 'approved').length };
  });
  const list = teams.filter((t) => t.status === tab);
  // Same count the database uses, so it includes hackers accepted before applications existed.
  const accepted = profiles.filter((p) => p.role === 'Hackers' && p.status === 'approved').length;
  const left = Math.max(0, limit - accepted);
  const full = accepted >= limit;
  const rejectTeam = (t) => {
    const note = prompt(`Reject team ${t.name}? Optional reason (everyone in the team will see it):`, '');
    if (note !== null) reviewTeam(t.name, 'rejected', note);
  };
  const removeMember = (p) => {
    const note = prompt(`Remove ${p.name} from the event? Optional reason (they will see it):`, '');
    if (note !== null) review(p.id, 'rejected', note);
  };
  const size = (n) => `${n} ${n === 1 ? 'person' : 'people'}`;
  return (
    <Page title="Applications" photo="p4" back={back}>
      <div className={`capacity ${full ? 'full' : ''}`} role="status">
        <b>{accepted} of {limit} places filled</b>
        <progress max={limit} value={Math.min(accepted, limit)} aria-label="Places filled" />
        <small>{full ? 'All places are taken. Reject a team or remove someone in the Accepted tab to free a place.' : `${left} ${left === 1 ? 'place' : 'places'} left`}</small>
      </div>
      <button className="btn small" disabled={!apps.length} onClick={() => downloadCsv('applications.csv', applicationsCsv(profiles, apps))}>Export applications CSV</button>
      <div className="tabs pills green">
        {[['pending', 'Pending'], ['approved', 'Accepted'], ['rejected', 'Rejected']].map(([k, l]) => (
          <button key={k} aria-pressed={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l} ({teams.filter((t) => t.status === k).length})</button>
        ))}
      </div>
      {list.length === 0 && <p className="empty">No {tab === 'approved' ? 'accepted' : tab} teams.</p>}
      {list.map((t) => {
        // Teammates each describe the solution when they apply: the first answer leads, and only differing ones are added.
        const seen = new Set();
        const solutions = t.members.map((m) => ({ who: m.name, text: byId[m.id].motivation.trim() })).filter((s) => !seen.has(s.text.toLowerCase()) && seen.add(s.text.toLowerCase()));
        const tooBig = t.needs > left;
        const note = t.members.map((m) => byId[m.id].note).find(Boolean);
        return (
          <div key={t.name} className="ann teamCard">
            <div className="grow">
              <span className="chip General">{size(t.members.length)}</span>
              <h3 className="teamName">{t.name}</h3>
              <div className="teamSolution">
                <small>Solution</small>
                <p>{solutions[0].text}</p>
                {solutions.slice(1).map((s) => <p key={s.who} className="teamAlso"><small>{s.who} wrote: </small>{s.text}</p>)}
              </div>
              <ul className="teamMembers">
                {t.members.map((m) => {
                  const a = byId[m.id];
                  return (
                    <li key={m.id}>
                      <div className="grow">
                        <b>{m.name}</b>{m.status !== t.status && <span className={`chip ${m.status === 'pending' ? 'Important' : 'Schedule'}`}>{m.status === 'approved' ? 'Accepted' : m.status === 'pending' ? 'New' : 'Rejected'}</span>}
                        <p>{a.age != null && <>Age {a.age} · </>}{a.organisation}{a.skills && <> · {a.skills}</>}</p>
                        <p><a href={`mailto:${a.email}`}>{a.email}</a>{a.phone && <> · <a href={`tel:${a.phone}`}>{a.phone}</a></>}</p>
                      </div>
                      {m.status === 'approved' && <button className="linkInline" onClick={() => removeMember(m)}>Remove</button>}
                    </li>
                  );
                })}
              </ul>
              {note && <p><small>Note: </small>{note}</p>}
              <small>Applied {new Date(byId[t.members[0].id].created_at).toLocaleString()}</small>
              {tab !== 'approved' && tooBig && <small className="fieldErr" role="alert">Needs {size(t.needs).replace('people', 'places').replace('person', 'place')}, but only {left} left.</small>}
              <div className="reviewBtns">
                {t.needs > 0 && <button className="btn small" disabled={tooBig} onClick={() => reviewTeam(t.name, 'approved')}>Accept team</button>}
                {t.status !== 'rejected' && <button className="btn small danger" onClick={() => rejectTeam(t)}>Reject team</button>}
              </div>
            </div>
          </div>
        );
      })}
    </Page>
  );
}
