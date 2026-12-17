import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { activity } from '../content/activity';
import { contacts, conversations, type Thread } from './sample';
import './studio.css';

const tabs = ['Overview', 'Conversations', 'Knowledge gaps', 'Activity', 'Inbox'] as const;
type Tab = typeof tabs[number];
const icons = [
  'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  'M3 4h18v13H9l-6 4zM7 9h10M7 13h6',
  'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  'M2 12h5l3-8 4 16 3-8h5',
  'M3 5h18v14H3zM3 6l9 7 9-7',
];
const week = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const gap = (t: Thread) => !t.reviewed && (t.outcome === 'Unanswered' || t.flagged);
const dateAt = (age: number) => {
  const d = new Date();
  d.setDate(d.getDate() - age);
  return d;
};
const dateLabel = (age: number) => age === 0 ? 'Today' : age === 1 ? 'Yesterday' :
  dateAt(age).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function Studio() {
  const [tab, setTab] = useState<Tab>('Overview');
  const [threads, setThreads] = useState(conversations);
  const [inbox, setInbox] = useState(contacts);
  const [days, setDays] = useState(7);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All outcomes');
  const [selected, select] = useState<number>();
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [note, setNote] = useState('');
  const [drafts, setDrafts] = useState<{title:string;summary:string}[]>([]);
  const [removing, setRemoving] = useState(false);
  const [version, resetForm] = useState(0);
  const recent = threads.filter(t => t.age < days);
  const gaps = recent.filter(gap);
  const mail = inbox.filter(m => m.age < days);
  const unread = mail.filter(m => !m.read).length;
  const list = (tab === 'Knowledge gaps' ? gaps : recent).filter(t =>
    (filter === 'All outcomes' || filter === t.outcome) &&
    [t.topic, ...t.turns].join(' ').toLowerCase().includes(search.toLowerCase().trim()));
  const current = list.find(t => t.id === selected);
  const counts = Array.from({ length: days }, (_, i) => recent.filter(t => t.age === days - i - 1).length);
  const topics = [...new Set(recent.map(t => t.topic))].map(topic =>
    ({ topic, count: recent.filter(t => t.topic === topic).length })).sort((a,b) => b.count - a.count);

  function navigate(next: Tab, item?: Thread) {
    setTab(next); setSearch(''); setFilter('All outcomes'); select(item?.id);
    setRemoving(false); setNote(item ? notes[item.id] ?? '' : '');
    window.scrollTo(0, 0);
  }
  function edit(id: number, change: Partial<Thread>) {
    setThreads(threads.map(t => t.id === id ? { ...t, ...change } : t));
  }
  function rows(items: Thread[]) {
    return items.length ? items.map(t => <button key={t.id} className="row" onClick={() => navigate(tab === 'Overview' ? 'Conversations' : tab, t)}>
      <span><small>{dateLabel(t.age)} · {t.topic}</small><b>{t.turns[0]}</b></span>
      <span className="badge" data-warn={!!gap(t)}>{t.reviewed ? 'Reviewed' : t.flagged ? 'Flagged' : t.outcome}</span>
      <span aria-hidden="true">›</span>
    </button>) : <p className="empty">No matching conversations in this period.</p>;
  }

  return <div className="shell">
    <aside>
      <div className="brand"><span className="orb" aria-hidden="true"/><strong>Zee Studio</strong></div>
      <nav aria-label="Dashboard">{tabs.map((name,i) => <button key={name} aria-current={name === tab ? 'page' : undefined} onClick={() => navigate(name)}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d={icons[i]}/></svg>
        {name}{name === 'Inbox' && unread > 0 && <b>{unread}</b>}
      </button>)}</nav>
      <a href="/sandbox">Open Zee’s sandbox ↗</a>
    </aside>
    <main>
      <div className="notice"><strong>Sample data</strong> Visitor logging is off. Changes reset on reload.</div>
      <header><h1>{tab}</h1>
        {tab !== 'Activity' && <select aria-label="Date range" value={days} onChange={e => {setDays(Number(e.target.value)); select(undefined);}}>
          <option value="1">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option>
        </select>}
      </header>
      {tab === 'Overview' ? <>
        <section className="stats">
          {(['Conversations','Knowledge gaps','Inbox'] as const).map((name,i) =>
            <button key={name} onClick={() => navigate(name)}><span>{['Shared chats','Needs review','Contact requests'][i]} ↗</span>
            <strong>{[recent.length,gaps.length,mail.length][i]}</strong>
            <small>{[recent.reduce((n,t) => n+t.turns.length,0)+' messages','Unanswered or flagged',unread+' unread'][i]}</small></button>)}
        </section>
        <div className="panels">
          <section><h2>Shared conversations</h2>
            <div className="bars">{counts.map((n,i) => {
              const d = dateAt(days-i-1);
              const label = d.toLocaleDateString('en-US',{month:'short',day:'numeric'}) + ' · ' + n + (n === 1 ? ' chat' : ' chats');
              return <div key={i} title={label} aria-label={label} role="img">
                {days <= 7 && <small>{n}</small>}
                <i style={{height: Math.max(2, n / Math.max(...counts,1)*95)}}/>
                <small>{days <= 7 ? week[d.getDay()] : i % 6 === 0 ? d.getDate() : ''}</small>
              </div>;
            })}</div>
          </section>
          <section><h2>Top topics</h2>{topics.map(t =>
            <button key={t.topic} className="topic" onClick={() => {navigate('Conversations'); setSearch(t.topic);}}>
              {t.topic}<meter aria-hidden="true" min={0} max={recent.length} value={t.count}/>{t.count}
            </button>)}
            {!topics.length && <p>No topics yet.</p>}
          </section>
        </div>
        <section><header><h2>Recent conversations</h2><button onClick={() => navigate('Conversations')}>View all →</button></header>{rows(recent.slice(0,5))}</section>
      </> : tab === 'Activity' ? <>
        <section><h2>Draft an update</h2><p>Try a public update in this sample. Drafts stay on this page.</p>
          <form key={version} onSubmit={e => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const title = String(data.get('title')).trim(), summary = String(data.get('summary')).trim();
            if (!title || !summary) return;
            setDrafts([{title,summary}, ...drafts]); resetForm(version+1);
          }}>
            <label>Title<input name="title" maxLength={80} required pattern=".*\S.*"/></label>
            <label>Summary<textarea name="summary" maxLength={400} required/></label>
            <button className="primary">Save sample draft</button>
          </form>
        </section>
        {drafts.map((d,i) => <section key={i}><small>Sample draft</small><h2>{d.title}</h2><p>{d.summary}</p>
          <button onClick={() => setDrafts(drafts.filter((_,j) => i !== j))}>Discard draft</button></section>)}
        <section><h2>On the portfolio</h2>{activity().items.map(item => <article key={item.id}><small>{item.displayDate}</small><h3>{item.title}</h3><p>{item.summary}</p></article>)}</section>
      </> : tab === 'Inbox' ? <section><h2>Contact requests</h2>
        {mail.map(m => <article key={m.email}><small>{dateLabel(m.age)} · {m.read ? 'Read' : 'Unread'}</small><h3>{m.title}</h3>
          <p>{m.name} · {m.email}</p><p>{m.body}</p>
          <button onClick={() => setInbox(inbox.map(x => x === m ? {...x, read: !x.read} : x))}>Mark {m.read ? 'unread' : 'read'}</button>
        </article>)}
      </section> : current ? <section>
        <button onClick={() => { select(undefined); setRemoving(false); }}>← Back to list</button>
        <h2>{current.topic} · {dateLabel(current.age)}</h2>
        <small>{current.outcome} · Sample conversation #{current.id}</small>
        {current.turns.map((turn,i) => <div className="turn" key={i}><small>{i%2 ? 'Zee' : 'Visitor'}</small><p>{turn}</p></div>)}
        <label>Draft a knowledge correction<textarea placeholder="What should Zee know next time?" value={note} onChange={e => setNote(e.target.value)}/></label>
        <div className="tools">
          <button className="primary" disabled={!note.trim() || notes[current.id] === note} onClick={() => setNotes({...notes,[current.id]:note})}>{note && note === notes[current.id] ? 'Draft saved' : 'Save draft'}</button>
          <button onClick={() => edit(current.id, {flagged: !current.flagged, reviewed:false})}>{current.flagged ? 'Unflag' : 'Flag for review'}</button>
          <button onClick={() => edit(current.id, {reviewed: !current.reviewed})}>{current.reviewed ? 'Reopen' : 'Mark reviewed'}</button>
          {removing ? <><button onClick={() => setRemoving(false)}>Cancel</button><button className="danger" onClick={() => {
            setThreads(threads.filter(t => t.id !== current.id)); const next = {...notes}; delete next[current.id]; setNotes(next); setNote(''); setRemoving(false); select(undefined);
          }}>Confirm deletion</button></> : <button className="danger" onClick={() => setRemoving(true)}>Delete sample</button>}
        </div>
      </section> : <section>
        <div className="tools"><input type="search" aria-label="Search chats" placeholder="Search questions, replies or topics" value={search} onChange={e => setSearch(e.target.value)}/>
          <select aria-label="Outcome" value={filter} onChange={e => setFilter(e.target.value)}>{['All outcomes','Unanswered','Answered','Saved reply','Interrupted'].map(s => <option key={s}>{s}</option>)}</select>
        </div>
        {tab === 'Knowledge gaps' && <p>Unanswered questions and flagged conversations awaiting review.</p>}
        {rows(list)}
      </section>}
    </main>
  </div>;
}

createRoot(document.getElementById('studio')!).render(<Studio/>);

