import { useState } from 'react';
import { useT } from '../i18n.jsx';
import { Icon, I, Header } from '../ui.jsx';

export function Announcements({ back, anns, postAnn, delAnn, isOrganiser }) {
  const [f, setF] = useState('All');
  const { t } = useT();
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState({ tag: 'General', title: '', body: '' });
  const list = anns.filter((a) => f === 'All' || a.tag === f);
  const post = (e) => {
    e.preventDefault();
    postAnn(draft);
    setDraft({ tag: 'General', title: '', body: '' });
    setComposing(false);
  };
  return (
    <div className="screen">
      <Header photo="p10" title={t('home.alerts')} onBack={back} right={isOrganiser && <button aria-label="Write an announcement" aria-expanded={composing} onClick={() => setComposing(!composing)}><Icon d={I.edit} /></button>} />
      <div className="sheet">
        {composing && (
          <form className="form compose" onSubmit={post}>
            <select aria-label="Type" value={draft.tag} onChange={(e) => setDraft({ ...draft, tag: e.target.value })}>
              {['General', 'Important', 'Schedule'].map((t) => <option key={t}>{t}</option>)}
            </select>
            <input required aria-label="Title" maxLength={120} placeholder="Title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            <textarea required rows={3} aria-label="Message" placeholder="Message to all hackers" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
            <button className="btn small">Post announcement</button>
          </form>
        )}
        <div className="tabs pills">{['All', 'Important', 'Schedule', 'General'].map((x) => <button key={x} aria-pressed={f === x} className={f === x ? 'on' : ''} onClick={() => setF(x)}>{t(`tag.${x}`)}</button>)}</div>
        {list.length === 0 && <p className="empty">{t('ann.none')}</p>}
        {list.map((a) => (
          <div key={a.id} className={`ann ${a.urgent ? 'urgent' : ''}`}>
            <span className={`annIcon ${a.tag}`}><Icon d={a.tag === 'Schedule' ? I.cal : a.tag === 'General' ? I.help : I.mega} /></span>
            <div className="grow">
              <span className={`chip ${a.tag}`}>{t(`tag.${a.tag}`)}</span>
              <b>{a.title}</b><p>{a.body}</p><small>{a.time}</small>
            </div>
            {isOrganiser
              ? <button aria-label="Delete announcement" onClick={() => confirm('Delete this announcement?') && delAnn(a.id)}><Icon d={I.x} size={18} /></button>
              : <Icon d={I.chevron} size={18} />}
          </div>
        ))}
      </div>
    </div>
  );
}
