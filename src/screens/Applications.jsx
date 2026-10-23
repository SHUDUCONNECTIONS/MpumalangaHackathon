import { useEffect, useState } from 'react';
import { supabase } from '../backend.js';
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
            <small className="finePrint">Stay signed in on this device. Your application is linked to this browser until you are approved.</small>
            <button className="btn" disabled={checking} onClick={check}>{checking ? 'Checking…' : 'Check again'}</button>
          </>}
          <button className="btn danger" onClick={erase}>{rejected ? 'Delete my details' : 'Withdraw application'}</button>
        </div>
      </div>
    </div>
  );
}

export function Applications({ back, profiles, apps, review }) {
  const [tab, setTab] = useState('pending');
  const byId = Object.fromEntries(apps.map((a) => [a.id, a]));
  const people = profiles.filter((p) => byId[p.id]);
  const count = (s) => people.filter((p) => p.status === s).length;
  const list = people.filter((p) => p.status === tab);
  const decide = (p, status) => {
    if (status === 'rejected') {
      const note = prompt(`Reject ${p.name}? Optional reason (the applicant will see it):`, '');
      if (note !== null) review(p.id, status, note);
    } else review(p.id, status);
  };
  return (
    <Page title="Applications" photo="p4" back={back}>
      <div className="tabs pills green">
        {[['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']].map(([k, l]) => (
          <button key={k} aria-pressed={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l} ({count(k)})</button>
        ))}
      </div>
      {list.length === 0 && <p className="empty">No {tab} applications.</p>}
      {list.map((p) => {
        const a = byId[p.id];
        return (
          <div key={p.id} className="ann">
            <div className="grow">
              <span className="chip General">{p.team}</span>
              <b>{p.name}</b>
              <p>{a.organisation}</p>
              <p><a href={`mailto:${a.email}`}>{a.email}</a>{a.phone && <> · <a href={`tel:${a.phone}`}>{a.phone}</a></>}</p>
              {a.skills && <p><small>Skills: </small>{a.skills}</p>}
              <p>{a.motivation}</p>
              {a.note && <p><small>Note: </small>{a.note}</p>}
              <small>Applied {new Date(a.created_at).toLocaleString()}</small>
              <div className="reviewBtns">
                {p.status !== 'approved' && <button className="btn small" onClick={() => decide(p, 'approved')}>Approve</button>}
                {p.status !== 'rejected' && <button className="btn small danger" onClick={() => decide(p, 'rejected')}>Reject</button>}
              </div>
            </div>
          </div>
        );
      })}
    </Page>
  );
}
