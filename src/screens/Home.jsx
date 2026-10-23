import { useCountdown } from '../lib.js';
import { useT } from '../i18n.jsx';
import { Icon, I, Hero, Logo } from '../ui.jsx';

export function Home({ go, deadline, unread, isOrganiser, pending, helpWaiting }) {
  const t = useCountdown(deadline);
  const { t: tr } = useT();
  const tiles = [
    [tr('home.chat'), tr('home.chat.sub'), 'chat', 'chat', '#22b573'],
    [tr('home.alerts'), tr('home.alerts.sub'), 'alerts', 'mega', '#f5a623'],
    [tr('home.challenges'), tr('home.challenges.sub'), 'challenges', 'bulb', '#7c5cff'],
    [tr('home.programme'), tr('home.programme.sub'), 'programme', 'cal', '#17b8a6'],
    [tr('home.help'), helpWaiting ? tr('home.help.waiting', { n: helpWaiting }) : tr('home.help.sub'), 'help', 'team', '#eb4d6b'],
    isOrganiser
      ? [tr('home.applications'), pending ? tr('home.applications.pending', { n: pending }) : tr('home.applications.sub'), 'applications', 'user', '#2f80ed']
      : [tr('home.submit'), tr('home.submit.sub'), 'submit', 'upload', '#2f80ed'],
  ];
  return (
    <div className="screen">
      <Hero className="tall">
        <div className="row between">
          <Logo />
          <button className="bell" aria-label={tr('home.alerts')} onClick={() => go('alerts')}><Icon d={I.bell} />{unread > 0 && <em>{unread}</em>}</button>
        </div>
        <h1 className="homeTitle">Tourism Mpumalanga<br /><em>Hackathon Hub</em></h1>
        <p className="tag">Innovate • Collaborate • Transform Tourism</p>
      </Hero>
      <div className="pull">
        <button className={`timerCard ${t.isSet && t.left > 0 && t.left <= 600 ? 'soon' : ''}`} onClick={() => go('timer')}>
          <span>{t.isSet ? tr('timer.left') : tr('timer.unset')}</span>
          <div className="digits">
            <div><b>{t.h}</b><small>{tr('timer.hours')}</small></div><i>:</i>
            <div><b>{t.m}</b><small>{tr('timer.minutes')}</small></div><i>:</i>
            <div><b>{t.s}</b><small>{tr('timer.seconds')}</small></div>
          </div>
        </button>
        <div className="grid3">
          {tiles.map(([title, sub, to, ic]) => (
            <button key={to} className="tile" onClick={() => go(to)}>
              <span className="tileIcon"><Icon d={I[ic]} /></span>
              <b>{title}</b><small>{sub}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
