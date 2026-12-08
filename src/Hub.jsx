import { useEffect, useRef, useState } from 'react';
import { useTable, useSetting, useOnline, supabase, pushAnnouncement } from './backend.js';
import { DEFAULT_WEIGHTS, formatStamp } from './scoring.js';
import { event } from './data.js';
import { useT } from './i18n.jsx';
import { useStored, pad, useCountdown } from './lib.js';
import { Icon, I } from './ui.jsx';
import { Home } from './screens/Home.jsx';
import { ChatList, ChatRoom } from './screens/Chat.jsx';
import { Announcements } from './screens/Announcements.jsx';
import { Brief } from './screens/Brief.jsx';
import { Timer } from './screens/Timer.jsx';
import { Programme } from './screens/Programme.jsx';
import { Submit } from './screens/Submit.jsx';
import { STAFF } from './screens/Login.jsx';
import { Applications } from './screens/Applications.jsx';
import { MyTeam, MySubmissions, Privacy, Resources, Faqs, Settings, More } from './screens/Profile.jsx';
import { Judging } from './screens/Judging.jsx';
import { HelpDesk } from './screens/HelpDesk.jsx';
import { Dashboard } from './screens/Dashboard.jsx';
import { TeamFinder } from './screens/TeamFinder.jsx';
import { Reveal } from './screens/Reveal.jsx';
import { Rules } from './screens/Rules.jsx';
import { Photos } from './screens/Photos.jsx';

export default function Main({ user, logout }) {
  const { t: tr } = useT();
  const isOrganiser = user.role === 'Organiser';
  // Organisers who come in through the staff entrance start on the applications list.
  const [stack, setStack] = useState(() => (STAFF && user.role === 'Organiser' ? ['home', 'applications'] : ['home']));
  const screen = stack[stack.length - 1];
  const [chatId, setChatId] = useState(null);
  const [annSeen, setAnnSeen] = useStored(`annSeen:${user.id}`, 0);
  const [msgRows, reloadMsgs] = useTable('messages', true, 300);
  const [outbox, setOutbox] = useStored(`outbox:${user.id}`, []);
  const flushing = useRef(false);
  const [annRows, reloadAnns] = useTable('announcements');
  const [subRows, reloadSubs] = useTable('submissions');
  const staff = user.role === 'Judge' || user.role === 'Organiser';
  const [scoreRows, reloadScores] = useTable('scores', staff);
  // Only organisers need sign-ups as they happen; everyone else gets the list when the app opens or wakes.
  const [allProfiles] = useTable('profiles', true, 0, isOrganiser);
  const [postRows, reloadPosts] = useTable('team_posts', screen === 'finder');
  const [helpRows, reloadHelp] = useTable('help_requests');
  const helpWaiting = helpRows.filter((r) => r.status === 'open').length;
  const [weightsSetting, saveWeights] = useSetting('weights', staff);
  const weights = { ...DEFAULT_WEIGHTS, ...(weightsSetting || {}) };
  const [minSetting, saveMin] = useSetting('min_judges', staff);
  const [gallerySetting, saveGallery] = useSetting('gallery_public', isOrganiser);
  const minJudges = minSetting?.n ?? 2;
  const [limitSetting] = useSetting('max_hackers', isOrganiser);
  const [counts, setCounts] = useState({});
  // Organisers also receive pending/rejected applicants; everyone else only sees approved people.
  const profileRows = allProfiles.filter((p) => p.status === 'approved');
  const [appRows, reloadApps] = useTable('applications', user.role === 'Organiser');
  const pendingCount = allProfiles.filter((p) => p.status === 'pending').length;
  const [notif] = useStored('notif', true);
  const online = useOnline();
  const [toast, setToast] = useState('');
  const notify = (m) => { setToast(m); setTimeout(() => setToast(''), 4000); };
  const [chatSeen, setChatSeen] = useStored(`chatSeen:${user.id}`, {});
  const [dl, saveDl] = useSetting('deadline');
  const deadline = dl?.ts ?? null;
  const setDeadline = (ts) => saveDl({ ts });
  const t = useCountdown(deadline);
  const frozen = t.isSet && t.left === 0 && !isOrganiser;
  const soon = notif && t.isSet && t.left > 0 && t.left <= 600;
  const notified = useRef(false);
  useEffect(() => {
    if (soon && !notified.current) {
      notified.current = true;
      try { if ('Notification' in window && Notification.permission === 'granted') new Notification('Code freeze in 10 minutes', { body: 'Submit your final solution now.', icon: '/icon.svg', tag: 'freeze' }); } catch { /* ignore */ }
    }
    if (!soon && t.left > 600) notified.current = false;
  }, [soon, t.left]);

  const messages = {};
  msgRows.forEach((m) => {
    (messages[m.channel] ||= []).push({ id: m.id, from: m.from_name, text: m.text, time: formatStamp(m.created_at) });
  });
  const anns = [...annRows].reverse().map((a) => {
    const d = new Date(a.created_at);
    return { ...a, time: `${d.toLocaleDateString()} ${pad(d.getHours())}:${pad(d.getMinutes())}` };
  });
  const submissions = subRows.map((x) => ({ ...x, desc: x.descr, by: x.by_name, at: x.created_at }));
  const postAnn = async (a) => {
    const { data, error } = await supabase.from('announcements').insert({ tag: a.tag, title: a.title, body: a.body, urgent: a.tag === 'Important' }).select('id').single();
    if (error) { notify(error.message); return; }
    reloadAnns();
    pushAnnouncement(data.id);
  };
  const delAnn = async (id) => {
    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) notify(error.message); else reloadAnns();
  };
  const addSubmission = async (x, file) => {
    const row = { title: x.title, category: 'open', descr: x.desc, demo: x.demo, repo: x.repo, updated_at: new Date().toISOString() };
    if (file) {
      if (file.size > 10 * 1024 * 1024) { notify('File is larger than 10 MB'); return false; }
      const path = `${user.id}/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
      const up = await supabase.storage.from('submissions').upload(path, file);
      if (up.error) { notify(up.error.message); return false; }
      row.file_url = path; // private bucket: links are signed on demand (see files.jsx)
    }
    const { error } = await supabase.from('submissions').upsert(row, { onConflict: 'team' });
    if (error) { notify(error.message); return false; }
    reloadSubs(); return true;
  };
  const saveScore = async (submission_id, v) => {
    const { error } = await supabase.from('scores').upsert({ submission_id, judge_id: user.id, ...v }, { onConflict: 'submission_id,judge_id' });
    if (error) { notify(error.message); return false; }
    reloadScores(); loadCounts(); return true;
  };
  // Judges cannot read each other's scores, so ask the database how many judges each submission has.
  const loadCounts = async () => {
    const { data } = await supabase.rpc('score_counts');
    if (data) setCounts(Object.fromEntries(data.map((r) => [r.submission_id, r.judges])));
  };
  const ask = async (f) => {
    const { error } = await supabase.from('help_requests').insert({ topic: f.topic, details: f.details.trim(), location: f.location.trim() });
    if (error) { notify(/help_one_live/.test(error.message) ? 'Your team already has a request open' : error.message); return false; }
    reloadHelp(); notify('Request sent - a mentor will come to you'); return true;
  };
  const actHelp = async (id, action) => {
    const { error } = await supabase.rpc('update_help', { p_id: id, p_action: action });
    if (error) notify(error.message); else reloadHelp();
  };
  const review = async (id, status, note = '') => {
    const { error } = await supabase.rpc('review_application', { p_id: id, p_status: status, p_note: note });
    if (error) notify(error.message); else { reloadApps(); notify(status === 'approved' ? 'Accepted' : 'Rejected'); }
  };
  const reviewTeam = async (team, status, note = '') => {
    const { error } = await supabase.rpc('review_team', { p_team: team, p_status: status, p_note: note });
    if (error) notify(error.message); else { reloadApps(); notify(status === 'approved' ? 'Team accepted' : 'Team rejected'); }
  };
  const savePost = async (f) => {
    const { error } = await supabase.from('team_posts').upsert({ kind: f.kind, skills: f.skills.trim(), note: f.note.trim() }, { onConflict: 'user_id' });
    if (error) notify(error.message); else { reloadPosts(); notify('Posted'); }
  };
  const removePost = async (id) => {
    const { error } = await supabase.from('team_posts').delete().eq('id', id);
    if (error) notify(error.message); else reloadPosts();
  };
  const switchTeam = async (team, code) => {
    if (!confirm(`Leave ${user.team} and join ${team}?`)) return;
    const { error } = await supabase.rpc('switch_team', { p_team: team, p_team_code: code });
    // The team chat channel and submission both follow the team, so start fresh.
    if (error) notify(error.message); else location.reload();
  };
  const delSubmission = async (id) => {
    const { error } = await supabase.from('submissions').delete().eq('id', id);
    if (error) notify(error.message); else reloadSubs();
  };

  useEffect(() => {
    if (screen !== 'judging' || !staff) return undefined;
    loadCounts();
    const id = setInterval(loadCounts, 30000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, staff, subRows.length, scoreRows.length]);
  const helpSeen = useRef(null);
  useEffect(() => {
    const ids = helpRows.filter((r) => r.status === 'open').map((r) => r.id);
    if (helpSeen.current && (user.role === 'Mentor' || isOrganiser) && ids.some((i) => !helpSeen.current.open.includes(i))) notify('A team is asking for a mentor');
    const mineClaimed = helpRows.filter((r) => r.team === user.team && r.status === 'claimed').map((r) => r.id);
    if (helpSeen.current && user.role === 'Hackers' && mineClaimed.some((i) => !helpSeen.current.claimed.includes(i))) notify('A mentor is on the way to your table');
    helpSeen.current = { open: ids, claimed: mineClaimed };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [helpRows]);
  const tabFor = { home: 'home', chat: 'chat', room: 'chat', alerts: 'alerts', more: 'more' };
  const [chatTab, setChatTab] = useState('all');
  const go = (target) => {
    const [s, arg] = target.split(':');
    if (s === 'chat') setChatTab(arg || 'all');
    setStack((st) => (['home', 'chat', 'alerts', 'more'].includes(s) ? [s] : [...st, s]));
  };
  const back = () => setStack((st) => (st.length > 1 ? st.slice(0, -1) : st));
  const openChat = (id) => { setChatId(id); setStack((st) => [...st, 'room']); };
  const isNetworkError = (error) => !navigator.onLine || /fetch|network|timeout/i.test(error?.message || '');
  const send = async (id, text) => {
    if (!navigator.onLine) { setOutbox((o) => [...o, { channel: id, text }]); notify('Offline - your message will send when you reconnect'); return; }
    const { error } = await supabase.from('messages').insert({ channel: id, text });
    if (!error) { reloadMsgs(); return; }
    if (isNetworkError(error)) { setOutbox((o) => [...o, { channel: id, text }]); notify('Connection problem - will retry automatically'); } else notify(error.message);
  };
  // Send queued messages (oldest first) whenever we're back online.
  useEffect(() => {
    if (!online || outbox.length === 0 || flushing.current) return;
    flushing.current = true;
    (async () => {
      const queue = [...outbox];
      let sent = 0;
      for (const m of queue) {
        const { error } = await supabase.from('messages').insert(m);
        if (error && isNetworkError(error)) break;
        if (error) notify(error.message);
        sent += 1;
      }
      if (sent) setOutbox((o) => o.slice(sent));
      flushing.current = false;
      if (sent) reloadMsgs();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, outbox.length]);
  const delMsg = async (id) => {
    const { error } = await supabase.from('messages').delete().eq('id', id);
    if (error) notify(error.message); else reloadMsgs();
  };
  const unreadBy = {};
  Object.keys(messages).forEach((k) => { unreadBy[k] = Math.max(0, messages[k].length - (chatSeen[k] || 0)); });
  const chatUnread = Object.values(unreadBy).reduce((t, n) => t + n, 0);
  const roomCount = chatId ? (messages[chatId] || []).length : 0;
  useEffect(() => {
    if (screen === 'room' && chatId && (chatSeen[chatId] || 0) !== roomCount) setChatSeen({ ...chatSeen, [chatId]: roomCount });
  }, [screen, chatId, roomCount, chatSeen, setChatSeen]);
  const unreadTotal = Math.max(0, anns.length - annSeen);
  useEffect(() => { if (screen === 'alerts' && annSeen !== anns.length) setAnnSeen(anns.length); }, [screen, anns.length, annSeen, setAnnSeen]);

  const nav = [['home', tr('nav.home'), I.home], ['chat', tr('nav.chat'), I.chat], ['alerts', tr('nav.alerts'), I.bell], ['more', tr('nav.profile'), I.user]];
  const active = tabFor[screen] ?? stack.find((s) => tabFor[s]) ?? 'home';
  const hideNav = screen === 'timer' || screen === 'reveal';

  return (
    <div className="phoneWrap">
      <div className={`phone clay ${hideNav ? '' : 'hasNav'}`}>
        
        <div className="body" role="main">
          {!online && <div className="freezeBanner offline" role="status">{tr('banner.offline')}</div>}
          {soon && <div className="freezeBanner" role="alert"><Icon d={I.clock} size={18} /> {tr('banner.soon', { t: `${t.m}:${t.s}` })}</div>}
          {frozen && <div className="freezeBanner done" role="alert"><Icon d={I.alert} size={18} /> {tr('banner.frozen')}</div>}
          {screen === 'home' && <Home go={go} deadline={deadline} unread={unreadTotal} isOrganiser={isOrganiser} pending={pendingCount} helpWaiting={user.role === 'Hackers' ? 0 : helpWaiting} />}
          {screen === 'chat' && <ChatList key={chatTab} unreadBy={unreadBy} initialTab={chatTab} openChat={openChat} back={() => go('home')} messages={messages} user={user} />}
          {screen === 'room' && <ChatRoom id={chatId} back={back} messages={messages} send={send} delMsg={delMsg} pending={outbox.filter((o) => o.channel === chatId)} user={user} />}
          {screen === 'alerts' && <Announcements back={() => go('home')} anns={anns} postAnn={postAnn} delAnn={delAnn} isOrganiser={isOrganiser} />}
          {screen === 'brief' && <Brief back={back} go={go} />}
          {screen === 'timer' && <Timer deadline={deadline} setDeadline={setDeadline} isOrganiser={isOrganiser} back={back} />}
          {screen === 'programme' && <Programme back={back} />}
          {screen === 'submit' && <Submit back={back} addSubmission={addSubmission} frozen={frozen} existing={submissions.find((x) => x.team === user.team)} />}
          {screen === 'dashboard' && isOrganiser && <Dashboard back={back} profiles={profileRows} submissions={submissions} scores={scoreRows} messages={msgRows.length} pending={pendingCount}
            gallery={Boolean(gallerySetting?.on)} setGallery={(on) => saveGallery({ on })} />}
          {screen === 'applications' && isOrganiser && <Applications back={back} profiles={allProfiles} apps={appRows} review={review} reviewTeam={reviewTeam} limit={limitSetting?.n ?? event.places} />}
          {screen === 'judging' && staff && <Judging back={back} user={user} submissions={submissions} scores={scoreRows} saveScore={saveScore} delSubmission={delSubmission}
            counts={counts} profiles={allProfiles} weights={weights} setWeights={saveWeights} minJudges={minJudges} setMinJudges={(n) => saveMin({ n })} present={() => go('reveal')} />}
          {screen === 'reveal' && isOrganiser && <Reveal back={back} submissions={submissions} scores={scoreRows} weights={weights} />}
          {screen === 'finder' && <TeamFinder back={back} user={user} posts={postRows} members={profileRows} save={savePost} remove={removePost} switchTeam={switchTeam} />}
          {screen === 'help' && <HelpDesk back={back} user={user} rows={helpRows} ask={ask} act={actHelp} go={go} />}
          {screen === 'more' && <More go={go} user={user} pending={pendingCount} helpWaiting={helpWaiting} logout={() => { logout(); setStack(['home']); }} />}
          {screen === 'myteam' && <MyTeam back={back} user={user} members={profileRows.filter((m) => m.team === user.team)} />}
          {screen === 'mysubs' && <MySubmissions back={back} submissions={submissions} user={user} go={go} />}
          {screen === 'resources' && <Resources back={back} />}
          {screen === 'faqs' && <Faqs back={back} />}
          {screen === 'rules' && <Rules back={back} />}
          {screen === 'photos' && <Photos back={back} isOrganiser={isOrganiser} notify={notify} />}
          {screen === 'privacy' && <Privacy back={back} />}
          {screen === 'settings' && <Settings back={back} user={user} go={go} reset={async () => { await logout(); localStorage.clear(); location.reload(); }} />}
        </div>
        {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
        {!hideNav && (
          <nav className="nav">
            {nav.map(([k, l, d]) => (
              <button key={k} aria-label={l} aria-pressed={active === k} className={active === k ? 'on' : ''} onClick={() => go(k)}>
                <span><Icon d={d} size={22} />{k === 'alerts' && unreadTotal > 0 && <em>{unreadTotal}</em>}{k === 'chat' && chatUnread > 0 && <em>{chatUnread}</em>}</span><small>{l}</small>
              </button>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
