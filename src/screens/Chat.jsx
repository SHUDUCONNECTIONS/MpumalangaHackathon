import { useState } from 'react';
import { getChats } from '../data.js';
import { useT } from '../i18n.jsx';
import { Icon, I, img, Header } from '../ui.jsx';

export function ChatList({ openChat, back, messages, user, initialTab, unreadBy }) {
  const [tab, setTab] = useState(initialTab || 'all');
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const { t } = useT();
  const tabs = [['all', t('chat.all')], ['team', t('chat.team')], ['mentors', t('chat.mentors')]];
  const list = getChats(user).filter((c) => (tab === 'all' || c.tab === tab) && c.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="screen">
      <Header photo="p1" title={t('home.chat')} onBack={back} right={<button aria-label={t('chat.search')} onClick={() => setSearching(!searching)}><Icon d={I.search} /></button>} />
      <div className="sheet">
        {searching && <input className="search" autoFocus aria-label={t('chat.search')} placeholder={t('chat.search')} value={q} onChange={(e) => setQ(e.target.value)} />}
        <div className="tabs line">{tabs.map(([k, l]) => <button key={k} aria-pressed={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
        {list.map((c) => {
          const last = (messages[c.id] || []).slice(-1)[0];
          return (
            <button key={c.id} className="chatRow" onClick={() => openChat(c.id)}>
              <span className="avatar photo" style={{ backgroundImage: `url(${img(c.photo)})` }} />
              <div className="grow"><b>{c.name}</b><small>{last ? last.text : t('chat.none')}</small></div>
              <div className="meta"><small>{last?.time}</small>{unreadBy[c.id] > 0 && <em className="badge">{unreadBy[c.id]}</em>}</div>
            </button>
          );
        })}
        <button className="fab" aria-label={user.team ? `Message ${user.team}` : 'New message'} onClick={() => openChat(user.team ? `team:${user.team}` : 'general')}><Icon d={I.edit} /></button>
      </div>
    </div>
  );
}

// Who can read each channel, shown at the top of the room so nobody posts team plans to the whole event.
const AUDIENCE = {
  general: 'Everyone at the event can read this chat.',
  mentors: 'Everyone at the event can read this chat, including other teams. Use your team chat for private plans.',
  judges: 'Only judges and organisers can read this chat.',
};

export function ChatRoom({ id, back, messages, send, user, delMsg, pending }) {
  const c = getChats(user).find((x) => x.id === id);
  const [text, setText] = useState('');
  const { t } = useT();
  const msgs = messages[id] || [];
  const submit = (e) => { e.preventDefault(); if (text.trim()) { send(id, text.trim()); setText(''); } };
  return (
    <div className="screen">
      <Header photo={c.photo} title={c.name} onBack={back} />
      <p className={`roomNote ${c.tab === 'team' ? 'private' : ''}`}>{AUDIENCE[c.id] || 'Only your team can read this chat.'}</p>
      <div className="sheet room">
        <div className="msgs">
          {msgs.map((m, i) => (
            <div key={i} className={`msg ${m.from === user.name ? 'me' : ''}`}>
              {m.from !== user.name && <small className="who">{m.from}</small>}
              <p>{m.text}</p><small>{m.time}</small>
              {user.role === 'Organiser' && <button className="msgDel" aria-label="Delete message" onClick={() => delMsg(m.id)}><Icon d={I.x} size={14} /></button>}
            </div>
          ))}
          {pending.map((m, i) => (
            <div key={`p${i}`} className="msg me pending"><p>{m.text}</p><small>{t('chat.pending')}</small></div>
          ))}
        </div>
        <form className="composer" onSubmit={submit}>
          <input aria-label={t('chat.type')} placeholder={t('chat.type')} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
          <button aria-label={t('chat.send')}><Icon d={I.send} /></button>
        </form>
      </div>
    </div>
  );
}
