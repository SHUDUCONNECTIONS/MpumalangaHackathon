import { useState } from 'react';
import { useT } from '../i18n.jsx';
import { programme, days } from '../data.js';
import { Icon, I, Header } from '../ui.jsx';

export function Programme({ back }) {
  const [day, setDay] = useState(days[0][0]);
  const { t } = useT();
  return (
    <div className="screen">
      <Header photo="p7" title={t('home.programme')} onBack={back} />
      <div className="sheet">
        <div className="days">
          {days.map(([d, w]) => <button key={d} aria-pressed={day === d} className={day === d ? 'on' : ''} onClick={() => setDay(d)}><span>{d}</span><small>{w}</small></button>)}
        </div>
        {programme[day].length === 0 && <p className="empty">{t('programme.tba')}</p>}
        {programme[day].map(([time, title, where], i) => (
          <div key={i} className="session">
            <span className="dot" />
            <div className="grow"><small>{time}</small><b>{title}</b><small className="loc"><Icon d={I.pin} size={12} /> {where}</small></div>
            <Icon d={I.chevron} size={18} />
          </div>
        ))}
      </div>
    </div>
  );
}
