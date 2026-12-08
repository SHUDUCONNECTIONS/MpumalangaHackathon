import { useCountdown } from '../lib.js';
import { useT } from '../i18n.jsx';
import { Icon, I, Hero, Logo } from '../ui.jsx';

export function Home({ go, deadline, unread, isOrganiser, pending, helpWaiting }) {
  const t = useCountdown(deadline);
  const { t: tr } = useT();
  const tiles = [
    [tr('home.chat'), tr('home.chat.sub'), 'chat', 'chat', '#1f9d6b'],
    [tr('home.alerts'), tr('home.alerts.sub'), 'alerts', 'mega', '#e09a26'],
    [tr('home.brief'), tr('home.brief.sub'), 'brief', 'bulb', '#7b5cd6'],
    [tr('home.programme'), tr('home.programme.sub'), 'programme', 'cal', '#13958a'],
    [tr('home.help'), helpWaiting ? tr('home.help.waiting', { n: helpWaiting }) : tr('home.help.sub'), 'help', 'team', '#d9455f'],
    isOrganiser
      ? [tr('home.applications'), pending ? tr('home.applications.pending', { n: pending }) : tr('home.applications.sub'), 'applications', 'user', '#2f6fd0']
      : [tr('home.submit'), tr('home.submit.sub'), 'submit', 'upload', '#2f6fd0'],
    [tr('menu.rules'), tr('home.rules.sub'), 'rules', 'trophy', '#b7791f'],
    [tr('menu.photos'), tr('home.photos.sub'), 'photos', 'image', '#6b7f3a'],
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
        {/* Bento layout: big photo tile (chat), wide banner (Mentor Help), the rest small. Indexes match `tiles`. */}
        <div className="bento">
          {tiles.map(([title, sub, to, ic, color], i) => (
            <button key={to} className={`tile ${['tileBig', '', '', '', 'tileWide', '', '', ''][i]}`} style={{ '--c': color, '--i': i, gridArea: `t${i}` }} onClick={() => go(to)}>
              <span className="tileIcon"><Icon d={I[ic]} size={26} duo /></span>
              <span className="tileText"><b>{title}</b><small>{sub}</small></span>
              <span className="tileGhost" aria-hidden="true"><Icon d={I[ic]} size={96} /></span>
              {i === 0 && unread > 0 && <em className="tileBadge">{unread}</em>}
              {(i === 0 || i === 4) && <span className="tileGo" aria-hidden="true"><Icon d={I.arrowRight} size={18} /></span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
