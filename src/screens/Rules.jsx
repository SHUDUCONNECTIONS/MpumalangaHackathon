import { useState } from 'react';
import { useT } from '../i18n.jsx';
import { rules, prizes, incubation } from '../data.js';
import { Icon, I, Page } from '../ui.jsx';

export function Rules({ back }) {
  const { t } = useT();
  const [tab, setTab] = useState('rules');
  return (
    <Page title={t('menu.rules')} photo="p4" back={back}>
      <div className="tabs pills">
        {[['rules', t('rules.rules')], ['prizes', t('rules.prizes')]].map(([k, l]) => <button key={k} aria-pressed={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'rules' && (
        <ol className="ruleList">
          {rules.map(([title, body]) => <li key={title} className="card"><b>{title}</b><p>{body}</p></li>)}
        </ol>
      )}
      {tab === 'prizes' && <div className="card"><p>{incubation}</p></div>}
      {tab === 'prizes' && prizes.map((p, i) => (
        <div key={p.place} className={`prize card ${i === 0 ? 'top' : ''}`}>
          <span className="annIcon Schedule"><Icon d={I.trophy} /></span>
          <div className="grow"><small>{p.place}</small><b>{p.amount}</b><p>{p.note}</p></div>
        </div>
      ))}
    </Page>
  );
}
