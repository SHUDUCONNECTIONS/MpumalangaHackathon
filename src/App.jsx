import { configured, useAuth } from './backend.js';
import { useHash } from './lib.js';
import { LangProvider } from './i18n.jsx';
import Main from './Hub.jsx';
import { Login, STAFF } from './screens/Login.jsx';
import { Landing } from './screens/Landing.jsx';
import { ApplicationStatus } from './screens/Applications.jsx';
import { event } from './data.js';
import { eventPhase } from './eventTime.js';

// Demo mode skips sign-up and opens the Hub as an organiser, for showing the app off without a login.
// The database still rejects every write from the demo user, so leave it off for the real event.
const DEMO = import.meta.env.VITE_DEMO_MODE === 'true';

/* ---------- app shell ---------- */
export default function App() {
  if (!configured) {
    return <div className="phoneWrap"><div className="phone"><div className="body"><p className="empty">Backend not configured. Copy .env.example to .env and add your Supabase URL and anon key, then restart.</p></div></div></div>;
  }
  return <LangProvider><Authed /></LangProvider>;
}

function Authed() {
  const { ready, profile, join, logout, signIn, emailLink, refresh } = useAuth();
  const hash = useHash();
  const goTo = (h) => { window.location.hash = h; window.scrollTo(0, 0); };
  const frame = (child) => <div className="phoneWrap"><div className="phone"><div className="body">{child}</div></div></div>;
  if (!ready) return frame(<p className="empty">Loading…</p>);
  if (!profile && DEMO) {
    const demo = { id: '00000000-0000-0000-0000-000000000000', name: 'Demo User', team: 'Demo Team', role: 'Organiser', status: 'approved' };
    return <Main user={demo} logout={logout} />;
  }
  if (!profile) {
    if (STAFF) return frame(<Login onLogin={join} signIn={signIn} emailLink={emailLink} staff />);
    if (hash === '#apply' || hash === '#signin') {
      return frame(<Login key={hash} onLogin={join} signIn={signIn} emailLink={emailLink} initialMode={hash === '#signin' || eventPhase(event) !== 'open' ? 'email' : 'join'} onHome={() => goTo('top')} />);
    }
    return <Landing apply={() => goTo('apply')} signIn={() => goTo('signin')} />;
  }
  if (profile.status !== 'approved') return frame(<ApplicationStatus user={profile} refresh={refresh} />);
  return <Main user={profile} logout={logout} />;
}
