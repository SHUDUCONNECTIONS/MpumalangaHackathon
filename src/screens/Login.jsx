import { useEffect, useRef, useState } from 'react';
import { Icon, I, Logo } from '../ui.jsx';
import { AGE_MIN, AGE_MAX, validAge } from '../applications.js';
import { friendlyError } from '../errors.js';

// An inline fill-in-the-blank input.
// A hidden copy of the text in the same grid cell sets the width, so it fits exactly.
export const Blank = ({ value, placeholder, type, ...rest }) => (
  <span className="blankWrap" data-value={(type === 'password' ? '•'.repeat(value.length) : value) || placeholder}>
    <input data-blank className="blank" type={type} placeholder={placeholder} value={value} size={1} {...rest} />
  </span>
);

// Signing up is a road trip along the Panorama Route: one question per stop,
// and the photo behind you changes to that stop as you go.
export const ROUTE = [
  { place: 'Graskop', img: 'graskop', fact: 'The gateway to the Panorama Route, and home of the famous pancakes.' },
  { place: "Pilgrim's Rest", img: 'pilgrims', fact: 'A gold-rush town kept much as it was since gold was found here in 1873.' },
  { place: 'Lisbon Falls', img: 'lisbon', fact: 'At 94 metres, the highest waterfall in Mpumalanga.' },
  { place: "Bourke's Luck Potholes", img: 'bourkes', fact: 'Rock carved into deep cylinders by centuries of swirling water.' },
  { place: "God's Window", img: 'godswindow', fact: 'On a clear day the view stretches across the Lowveld towards Kruger.' },
  { place: 'Blyde River Canyon', img: 'blyde', fact: 'One of the largest green canyons on Earth. You made it.' },
];
// Full-screen photos: 1920px on computers, 1280px on tablets and 960px on phones (see public/images/route).
export const routePhoto = (r) => `/images/route/${r.img}-${window.matchMedia('(min-width: 900px)').matches ? 1920 : window.matchMedia('(min-width: 600px)').matches ? 1280 : 960}.jpg`;
// Hidden staff sign-in address. Not linked anywhere; access codes are still what keeps it safe.
export const STAFF_PATH = '/staff';
export const STAFF = window.location.pathname.replace(/\/+$/, '') === STAFF_PATH;
export const ROLES = [['Hackers', 'a hacker'], ['Mentor', 'a mentor'], ['Judge', 'a judge'], ['Organiser', 'an organiser']];
export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const ROAD = 'M 10 50 C 120 8, 210 84, 330 44 S 540 8, 660 46 S 860 82, 990 30';

// Winding road along the bottom. The gold part is how far you have come; reached stops can be tapped to go back.
export function RouteMap({ stops, here, reached, go }) {
  const ref = useRef(null);
  const [pts, setPts] = useState(null);
  useEffect(() => {
    const p = ref.current;
    const len = p.getTotalLength();
    setPts(stops.map((_, i) => p.getPointAtLength((len * i) / (stops.length - 1))));
  }, [stops.length]);
  const doneX = pts ? pts[here].x : 0;
  return (
    <div className="routeMap">
      <svg viewBox="0 0 1000 90" preserveAspectRatio="none" aria-hidden="true">
        <defs><clipPath id="routeDone"><rect className="doneClip" width="1000" height="90" style={{ transform: `scaleX(${doneX / 1000})` }} /></clipPath></defs>
        <path ref={ref} className="road" d={ROAD} />
        <path className="done" d={ROAD} clipPath="url(#routeDone)" />
      </svg>
      {pts && stops.map((s, i) => (
        <button key={s.place} type="button" disabled={i > reached} onClick={() => go(i)}
          className={`pin ${i <= reached ? 'reached' : ''} ${i === here ? 'here' : ''}`}
          style={{ left: `${pts[i].x / 10}%`, top: `${(pts[i].y / 90) * 100}%` }}
          aria-label={`${s.place}${i === here ? ', you are here' : i > reached ? ', not reached yet' : ''}`}>
          <i /><span>{s.place}</span>
        </button>
      ))}
    </div>
  );
}

// The public landing page is the hacker application. Mentors, judges and organisers
// sign in at the unlinked /staff address instead (see STAFF_PATH).
export function Login({ onLogin, signIn, emailLink, staff, initialMode = 'join', onHome }) {
  const [f, setF] = useState({ name: '', team: '', role: staff ? 'Organiser' : 'Hackers', code: '', teamCode: '', age: '', email: '', phone: '', organisation: '', skills: '', motivation: '', password: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const hacker = f.role === 'Hackers';
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [stamped, setStamped] = useState(false);
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);

  // Staff only pass three stops: who you are, your access code, then the pass.
  const stops = hacker ? ROUTE : [ROUTE[0], ROUTE[1], ROUTE[5]];
  const last = stops.length - 1;
  const valid = hacker
    ? [f.name.trim() && validAge(f.age), f.team.trim() && f.teamCode.length >= 4, EMAIL_RE.test(f.email.trim()) && f.password.length >= 8, f.organisation.trim(), f.motivation.trim(), true]
    : [f.name.trim(), f.team.trim() && f.code, true];
  const [step, setStep] = useState(0);
  const [reachedRaw, setReached] = useState(0);
  const reached = Math.min(reachedRaw, last);
  const go = (i) => { setErr(''); setStamped(false); setStep(i); setReached((r) => Math.max(r, i)); };

  // Put the cursor in the first blank of each new stop (not on first load, so phones don't pop the keyboard).
  const stage = useRef(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) { moved.current = true; return; }
    stage.current?.querySelector('[data-blank]')?.focus({ preventScroll: true });
  }, [step, mode]);

  // Enter moves to the next blank; on the last blank of a stop it drives on to the next stop.
  const onKeyDown = (e) => {
    if (e.key !== 'Enter' || e.target.tagName === 'TEXTAREA' || !e.target.matches('[data-blank]')) return;
    const blanks = [...stage.current.querySelectorAll('[data-blank]')];
    const nextBlank = blanks[blanks.indexOf(e.target) + 1];
    e.preventDefault();
    if (nextBlank) nextBlank.focus(); else e.currentTarget.requestSubmit();
  };
  const submit = async (e) => {
    e.preventDefault();
    if (mode === 'email') {
      setBusy(true); setErr('');
      try { await signIn(email, password); } catch (x) { setErr(friendlyError(x, 'Could not sign in')); setBusy(false); }
      return;
    }
    if (step < last) { if (valid[step]) go(step + 1); return; }
    setBusy(true); setErr(''); setStamped(true);
    await new Promise((r) => setTimeout(r, 700));
    try { await onLogin(f); } catch (x) { setStamped(false); setErr(friendlyError(x, 'Could not sign in')); setBusy(false); }
  };
  const sendLink = async () => {
    setBusy(true); setErr(''); setSent(false);
    try { await emailLink(email); setSent(true); } catch (x) { setErr(friendlyError(x, 'Could not send the link')); }
    setBusy(false);
  };
  const fixStep = /team code|access code|is full|team name/i.test(err) ? 1 : /email|password/i.test(err) ? 2 : /\bage\b|\bname\b/i.test(err) ? 0 : null;

  const stop = stops[step];
  const roleLabel = ROLES.find(([v]) => v === f.role)[1];
  const rows = hacker
    ? [['Name', f.name, 0], ['Age', f.age, 0], ['Team', f.team, 1], ['Email', f.email, 2], ...(f.phone ? [['Phone', f.phone, 2]] : []),
      ['From', f.organisation, 3], ...(f.skills ? [['Brings', f.skills, 3]] : []), ['Solution', f.motivation, 4]]
    : [['Joining as', roleLabel, 0], ['Team', f.team, 1]];

  return (
    <form className="route" onSubmit={submit} onKeyDown={onKeyDown} noValidate={mode === 'join' && step === last}>
      <div className="routeBg" aria-hidden="true">
        {ROUTE.map((r) => {
          const active = r === (mode === 'email' ? ROUTE[5] : stop);
          // Only fetch the photos you can see or are about to drive to.
          const load = active || stops.indexOf(r) <= reached + 1 && stops.includes(r);
          return <div key={r.img} className={active ? 'on' : ''} style={load ? { backgroundImage: `url(${routePhoto(r)})` } : undefined} />;
        })}
      </div>

      <header className="routeTop">
        {onHome ? <button type="button" className="routeHome" onClick={onHome} aria-label="Mpumalanga Tourism: back to the website"><Icon d={I.arrowLeft} size={18} /><Logo small /></button> : <Logo small />}
        <button type="button" className="routeSwitch" onClick={() => { setMode(mode === 'join' ? 'email' : 'join'); setErr(''); setSent(false); }}>
          <Icon d={mode === 'join' ? I.key : I.arrowLeft} size={16} />
          <span>{mode === 'join' ? <><span className="wideOnly">Already applied? </span><b>Sign in</b></> : 'Back to sign-up'}</span>
        </button>
      </header>

      <main className="routeMain">
        {mode === 'email' ? (
          <div className="routeStage" ref={stage} key="email">
            <span className="stopTag">Welcome back</span>
            <p className="big">
              My email is <Blank required type="email" aria-label="Email you applied with" placeholder="your email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              {' '}and my password is <Blank required type="password" aria-label="Password" placeholder="your password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />.
            </p>
            <p className="routeHint">Accepted? You go straight into the Hub. Still waiting? You will see your application status.</p>
            {sent && <p className="routeHint" role="status">Done. Check your inbox for the sign-in link.</p>}
            {err && <p className="routeErr" role="alert">{err}</p>}
            <div className="routeNav">
              <button className="goBtn" disabled={busy || !EMAIL_RE.test(email.trim()) || !password}>
                <span className="goText"><small>Welcome back</small><b>{busy ? 'Signing in…' : 'Open the Hub'}</b></span>
                <span className="goIcon" aria-hidden="true"><Icon d={I.arrowRight} size={20} /></span>
              </button>
            </div>
            <p className="routeFine">Forgot your password? <button type="button" className="linkInline" disabled={busy || !EMAIL_RE.test(email.trim())} onClick={sendLink}>Email me a sign-in link</button></p>
          </div>
        ) : (
          <div className="routeStage" ref={stage} key={step}>
            <span className="stopTag">{staff ? 'Staff entrance · ' : ''}Stop {step + 1} of {stops.length}</span>
            <p className="stopPlace">{stop.place}</p>
            <p className="stopFact">{stop.fact}</p>

            {step === 0 && (staff ? (
              <p className="big">
                Sawubona! My name is <Blank required maxLength={80} aria-label="Your name" placeholder="your name" value={f.name} onChange={set('name')} autoComplete="name" />
                {' '}and I'm here as{' '}
                <span className="blankWrap" data-value={`${roleLabel} ▾`}>
                  <select data-blank className="blank" aria-label="Your role" value={f.role} onChange={set('role')}>
                    {ROLES.filter(([v]) => v !== 'Hackers').map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </span>.
              </p>
            ) : (<>
              <p className="big">
                Sawubona! My name is <Blank required maxLength={80} aria-label="Your name" placeholder="your name" value={f.name} onChange={set('name')} autoComplete="name" />,
                {' '}I'm <Blank required inputMode="numeric" maxLength={3} aria-label="Your age in years" placeholder="age" value={f.age}
                  onChange={(e) => setF({ ...f, age: e.target.value.replace(/\D/g, '').slice(0, 3) })} aria-invalid={f.age !== '' && !validAge(f.age)} />
                {' '}years old, and I want a seat at the hackathon.
              </p>
              {f.age !== '' && !validAge(f.age) && <p className="routeHint" role="status">Enter your age in years, as a number between {AGE_MIN} and {AGE_MAX}.</p>}
            </>))}
            {step === 1 && (hacker ? <>
              <p className="big">
                My crew is called <Blank required maxLength={60} aria-label="Team name" placeholder="team name" value={f.team} onChange={set('team')} />,
                and our secret password is <Blank required type="password" minLength={4} aria-label="Team code, at least 4 characters" placeholder="4+ characters" value={f.teamCode} onChange={set('teamCode')} />.
              </p>
              <p className="routeHint">Everyone enters as a team, even a team of one. New team? Make up a name and password, and share them with your crew if you have one. Joining a team? Ask a teammate for them.</p>
            </> : (
              <p className="big">
                I'm with <Blank required maxLength={60} aria-label="Team or group" placeholder="your group" value={f.team} onChange={set('team')} />,
                and my access code is <Blank required type="password" aria-label="Access code" placeholder="from the organisers" value={f.code} onChange={set('code')} />.
              </p>
            ))}
            {hacker && step === 2 && (
              <p className="big">
                Drop me a line at <Blank required type="email" maxLength={200} aria-label="Email" placeholder="your email" value={f.email} onChange={set('email')} autoComplete="email" />
                {' '}or call me on <Blank type="tel" maxLength={30} aria-label="Phone (optional)" placeholder="phone (optional)" value={f.phone} onChange={set('phone')} autoComplete="tel" />.
                {' '}To get back in, my password is <Blank required type="password" minLength={8} maxLength={72} aria-label="Choose a password, at least 8 characters" placeholder="8+ characters" value={f.password} onChange={set('password')} autoComplete="new-password" />.
              </p>
            )}
            {hacker && step === 3 && (
              <p className="big">
                I'm from <Blank required maxLength={200} aria-label="University, college, school or organisation" placeholder="university, college or organisation" value={f.organisation} onChange={set('organisation')} />,
                and I bring <Blank maxLength={500} aria-label="Skills (optional)" placeholder="skills (optional)" value={f.skills} onChange={set('skills')} /> to the table.
              </p>
            )}
            {hacker && step === 4 && <>
              <p className="big lead">From up here, this is the solution I want to build:</p>
              <div className="postcard">
                <small>My solution for Mpumalanga tourism</small>
                <textarea data-blank required rows={5} maxLength={1000} aria-label="Describe your solution" placeholder="The problem I want to fix, and how my solution makes tourism here better, easier or more convenient…" value={f.motivation} onChange={set('motivation')} />
              </div>
            </>}
            {step === last && <>
              <p className="big lead">{hacker ? 'Your Panorama Pass is ready.' : 'Welcome aboard.'}</p>
              <div className={`pass ${stamped ? 'stamped' : ''}`}>
                <div className="passHead">
                  <div><small>Panorama Pass · Hackathon 2026</small><br /><b>{f.name}</b></div>
                  <small>Admit one</small>
                </div>
                <div className="passRows">
                  {rows.map(([label, value, at]) => (
                    <div key={label} className="passRow">
                      <small>{label}</small>
                      <span className={label === 'Solution' ? 'quote' : ''}>{label === 'Solution' ? `“${value}”` : value}</span>
                      <button type="button" onClick={() => go(at)} aria-label={`Edit ${label}`}>Edit</button>
                    </div>
                  ))}
                </div>
                <div className="stamp" aria-hidden="true">{hacker ? <>APPLIED<br />✓</> : <>ADMIT<br />✓</>}</div>
              </div>
            </>}

            {err && <p className="routeErr" role="alert">{err}{fixStep != null && fixStep <= last && <> · <button type="button" className="linkInline" onClick={() => go(fixStep)}>Fix it</button></>}</p>}
            <div className="routeNav">
              {step > 0 && <button type="button" className="backBtn" onClick={() => go(step - 1)} aria-label={`Back to ${stops[step - 1].place}`}><Icon d={I.arrowLeft} size={22} /></button>}
              <button className={`goBtn ${step === last ? 'final' : ''}`} disabled={busy || !valid[step]}>
                <span className="goText">
                  {busy ? <b>Sending…</b>
                    : step < last ? <><small>Next stop</small><b>{stops[step + 1].place}</b></>
                      : <><small>{hacker ? 'Last step' : 'All set'}</small><b>{hacker ? 'Stamp it & send' : 'Let me in'}</b></>}
                </span>
                <span className="goIcon" aria-hidden="true"><Icon d={step === last ? I.stamp : I.arrowRight} size={20} /></span>
              </button>
              {step < last && <span className="routeKey">or press <kbd>Enter ↵</kbd></span>}
            </div>
            {(step === 0 || step === last) && (
              <p className="routeFine">{hacker ? 'Organisers review every application and can see your email and phone number. ' : ''}Your name, team and messages are shared with other participants. See Settings &gt; Privacy after signing in.</p>
            )}
          </div>
        )}
      </main>

      {mode === 'join' && <RouteMap stops={stops} here={step} reached={reached} go={go} />}
    </form>
  );
}
