import { FileLink } from '../files.jsx';
import { useEffect, useState } from 'react';
import { supabase, pushConfigured, pushState, enablePush, disablePush } from '../backend.js';
import { LANGS, useT } from '../i18n.jsx';
import { safeHref } from '../safe.js';
import { faqs, resources } from '../data.js';
import credits from '../credits.json';
import { useStored } from '../lib.js';
import { Icon, I, Hero, img, Page } from '../ui.jsx';

export function MyTeam({ back, user, members }) {
  return (
    <Page title="My Team" photo="p8" back={back}>
      <h3 className="pageTitle">{user.team}</h3>
      {members.map((m) => (
        <div key={m.id} className="chatRow"><span className="avatar photo" style={{ backgroundImage: `url(${img('p8')})` }} />
          <div className="grow"><b>{m.name}{m.id === user.id ? ' (you)' : ''}</b><small>{m.role}</small></div></div>
      ))}
    </Page>
  );
}

export function MySubmissions({ back, submissions, user, go }) {
  const mine = submissions.filter((x) => x.team === user.team);
  return (
    <Page title="My Submissions" photo="p9" back={back}>
      {mine.length === 0 && <div className="empty">No submissions yet.<br /><button className="btn small" onClick={() => go('submit')}>Submit a project</button></div>}
      {mine.length > 0 && <button className="btn small" onClick={() => go('submit')}>Update submission</button>}
      {mine.map((x, i) => (
        <div key={i} className="ann"><div className="grow">
          <b>{x.title}</b><p>{x.desc}</p>
          {x.demo && <p><a href={safeHref(x.demo)} target="_blank" rel="noreferrer">Demo</a></p>}
          {x.repo && <p><a href={safeHref(x.repo)} target="_blank" rel="noreferrer">Repository</a></p>}
          {x.file_url && <p><FileLink value={x.file_url} /></p>}
          <small>{new Date(x.at).toLocaleString()} · by {x.by}</small></div></div>
      ))}
    </Page>
  );
}

export function Privacy({ back }) {
  return (
    <Page title="Privacy" photo="p5" back={back}>
      <h3 className="pageTitle">What we collect</h3>
      <p className="credit">Your name, team, role, the messages you send in the app, and any project details or files your team submits. If you applied as a hacker: your age, and the email, phone number, organisation, skills and solution description from your application, which only organisers can see. If you save an account, your email address. If you turn on notifications, the address your browser gives us for sending them to this phone (deleted when you turn them off or delete your data).</p>
      <h3 className="pageTitle">Why</h3>
      <p className="credit">To run the hackathon: chat, announcements, submissions and judging. We do not sell your data or use it for advertising.</p>
      <h3 className="pageTitle">Who can see it</h3>
      <p className="credit">Chat in General and Mentors is visible to all participants. Team chat is visible to your team. Judges and organisers can see submissions and scores. Event photos the organisers post are public on the website for anyone to download; ask an organiser to remove one you appear in.</p>
      <h3 className="pageTitle">Keeping and deleting it</h3>
      <p className="credit">You can erase your profile and messages at any time under Settings &gt; Delete my data. Organisers will remove remaining event data after the event closes. Team submissions may be kept for results, without your name.</p>
      <h3 className="pageTitle">Contact</h3>
      <p className="credit">Ask an organiser at the event desk. (Organisers: add an official contact email here in src/App.jsx.)</p>
    </Page>
  );
}

export function Settings_account({ user }) {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const save = async (e) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ email });
    setMsg(error ? error.message : 'Saved. You can now get a sign-in link at this email on any device.');
  };
  return (
    <form className="form" onSubmit={save}>
      <h3 className="pageTitle">Save my account</h3>
      <label>Email<input required type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <button className="btn small">Save account</button>
      {msg && <p className="empty" role="status">{msg}</p>}
      <small>Signed in as {user.name}. Without an email, logging out loses access to this profile.</small>
    </form>
  );
}

export function Resources({ back }) {
  return (
    <Page title="Resources" photo="p5" back={back}>
      {resources.length === 0 && <p className="empty">No resources have been shared yet.</p>}
      {resources.map((r) => (
        <a key={r.title} className="session" href={r.url} target="_blank" rel="noreferrer">
          <span className="annIcon General"><Icon d={I.file} /></span>
          <div className="grow"><b>{r.title}</b><small>{r.sub}</small></div><Icon d={I.chevron} size={18} />
        </a>
      ))}
    </Page>
  );
}

export function Faqs({ back }) {
  const [open, setOpen] = useState(0);
  return (
    <Page title="FAQs" photo="p3" back={back}>
      {faqs.length === 0 && <p className="empty">No FAQs yet.</p>}
      {faqs.map(([q, a], i) => (
        <div key={q} className="faq" role="button" tabIndex={0} aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.currentTarget.click(); } }}>
          <b>{q}</b>{open === i && <p>{a}</p>}
        </div>
      ))}
    </Page>
  );
}

// Real push (reaches the phone with the app closed). Hidden until VITE_VAPID_PUBLIC_KEY is set.
function PushToggle() {
  const { t } = useT();
  const [state, setState] = useState('loading');
  const [busy, setBusy] = useState(false);
  useEffect(() => { pushState().then(setState); }, []);
  if (!pushConfigured || state === 'loading') return null;
  if (state === 'unsupported') return <p className="credit">{t('settings.push.unsupported')}</p>;
  const toggle = async (on) => {
    setBusy(true);
    try { setState(await (on ? enablePush() : disablePush())); } catch (x) { alert(x.message || 'Could not change notifications'); }
    setBusy(false);
  };
  return <>
    <label className="switch"><span>{t('settings.push')}</span><input type="checkbox" disabled={busy || state === 'blocked'} checked={state === 'on'} onChange={(e) => toggle(e.target.checked)} /></label>
    {state === 'on' && <p className="credit">{t('settings.push.on')}</p>}
    {state === 'blocked' && <p className="credit">{t('settings.push.blocked')}</p>}
  </>;
}

export function Settings({ back, user, reset, go }) {
  const { t, lang, setLang } = useT();
  const [notif, setNotif] = useStored('notif', true);
  return (
    <Page title={t('menu.settings')} photo="p5" back={back}>
      <label className="switch"><span>{t('settings.language')}</span>
        <select value={lang} onChange={(e) => setLang(e.target.value)}>{LANGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </label>
      <PushToggle />
      <label className="switch"><span>{t('settings.reminders')}</span><input type="checkbox" checked={notif} onChange={(e) => { setNotif(e.target.checked); if (e.target.checked && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission(); }} /></label>
      <Settings_account user={user} />
      <h3 className="pageTitle">Photo credits</h3>
      {credits.map((c) => (
        <p key={c.file} className="credit"><a href={c.url} target="_blank" rel="noreferrer">{c.title.replace(/.jpg$/, '')}</a> by {c.author} — {c.license}, via Wikimedia Commons</p>
      ))}
      <p className="empty">Signed in as {user.name} ({user.role})</p>
      <button className="btn" onClick={() => go('privacy')}>Privacy &amp; data</button>
      <button className="btn danger" onClick={async () => {
        if (!confirm('Delete your profile and messages permanently? This cannot be undone.')) return;
        await disablePush().catch(() => {});
        const { error } = await supabase.rpc('delete_my_data');
        if (error) alert(error.message); else { localStorage.clear(); location.reload(); }
      }}>Delete my data</button>
      <button className="btn danger" onClick={() => { if (confirm('Clear all local hackathon data on this device?')) reset(); }}>Reset app data</button>
    </Page>
  );
}

export function More({ go, user, logout, pending, helpWaiting }) {
  const { t } = useT();
  const staff = user.role === 'Judge' || user.role === 'Organiser';
  const count = (n) => (n ? ` (${n})` : '');
  const items = [
    ...(staff ? [[t('menu.judging'), 'trophy', 'judging']] : []),
    ...(user.role === 'Organiser' ? [[t('menu.applications') + count(pending), 'user', 'applications'], [t('menu.dashboard'), 'group', 'dashboard']] : []),
    [t('menu.myteam'), 'team', 'myteam'], [t('menu.finder'), 'group', 'finder'], [t('menu.mysubs'), 'file', 'mysubs'],
    [t('menu.rules'), 'trophy', 'rules'], [t('menu.photos'), 'image', 'photos'],
    [t('menu.resources'), 'file', 'resources'], [t('menu.faqs'), 'help', 'faqs'], [t('menu.settings'), 'gear', 'settings'],
    [t('menu.help') + count(user.role !== 'Hackers' && helpWaiting), 'help', 'help'], [t('menu.logout'), 'logout', 'LOGOUT'],
  ];
  return (
    <div className="screen">
      <Hero className="mid"><h1>{t('menu.more')}</h1></Hero>
      <div className="pull">
        <div className="profile">
          <span className="avatar big"><Icon d={I.user} size={30} /></span>
          <div><b>{user.name}</b><small>{user.team}</small><span className="chip Hackers">{user.role}</span></div>
        </div>
        <div className="menu">
          {items.map(([l, ic, to]) => (
            <button key={to} onClick={() => (to === 'LOGOUT' ? logout() : go(to))}><Icon d={I[ic]} size={20} /><span>{l}</span><Icon d={I.chevron} size={16} /></button>
          ))}
        </div>
      </div>
    </div>
  );
}
