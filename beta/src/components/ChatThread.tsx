import { useEffect, useId, useRef, useState } from 'react';
import { destinations, type Destination } from '../sandbox/guide';
import { pieces } from '../sandbox/links';
import { STARTERS, TROUBLE, type CreatureChat } from '../sandbox/useCreatureChat';
import { Creature } from './Creature';
import { PrimaryButton } from './PrimaryButton';
import '../styles/chat.css';

/** A reply's text with its safe links as anchors. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {pieces(text).map((p, i) => (p.href
        ? <a key={i} href={p.href} {...(p.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}>{p.text}</a>
        : <span key={i}>{p.text}</span>))}
    </>
  );
}

/** The creature in his rig: shadow, float, and the look target (--lx/--ly). */
export function CreatureRig({ chat }: { chat: CreatureChat }) {
  return (
    <div className={`creature-rig mood-${chat.mood}`} data-visit={chat.visit}>
      <span className="creature-shadow" aria-hidden="true" />
      <div ref={chat.lookRef} className={`creature-bob mood-${chat.mood}`} data-mood={chat.mood}>
        <Creature motion={chat.motion} mood={chat.mood} visit={chat.visit} onVisitDone={chat.setVisit} />
      </div>
    </div>
  );
}

/** One field and the same draft throughout the interaction. */
export function Composer({ chat, onAsk, compact = false, dock = false }: {
  chat: CreatureChat; onAsk: (text: string) => void; compact?: boolean; dock?: boolean;
}) {
  const id = useId();
  const { busy, draft, mood } = chat;
  const listen = (input: HTMLInputElement) => {
    if (busy || mood === 'talk' || mood === 'unsure') return;
    chat.setMood('listen');
    const progress = Math.min(1, (input.selectionStart ?? 0) / Math.max(12, input.clientWidth / 9));
    chat.face(compact ? -1 + progress * 0.6 : -0.7 + 1.4 * progress, compact ? -0.4 : 0.9);
  };

  return (
    <form className="ask" onSubmit={(e) => { e.preventDefault(); if (!busy) onAsk(draft); }}>
      <div className="ask-head">
        <label className="sec" htmlFor={id}>Ask</label>
        {!dock && !compact && chat.lines.length > 1 && !busy ? (
          <button type="button" className="text-btn" onClick={chat.startOver}>Start over</button>
        ) : null}
      </div>
      <div className="ask-row">
        <input
          ref={chat.inputRef} id={id} value={draft} maxLength={800} autoComplete="off"
          placeholder={compact || !dock ? 'Ask me about John…' : 'Ask a follow-up…'}
          onChange={(e) => { chat.setDraft(e.target.value); listen(e.target); chat.typed(); }}
          onFocus={e => listen(e.target)}
          onSelect={e => listen(e.currentTarget)}
          onBlur={() => { if (mood === 'listen') chat.setMood('idle'); }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && busy) {
              e.preventDefault();
              chat.stop();
            }
          }}
        />
        {busy ? (
          <PrimaryButton aria-label="Stop answering"
            onClick={(e) => { e.preventDefault(); chat.stop(); }}>
            <span className="stop-glyph" aria-hidden="true" /><span className="btn-text">Stop</span>
          </PrimaryButton>
        ) : (
          <PrimaryButton type="submit" aria-label="Send" disabled={!draft.trim()}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 16V4m-5.5 5.5L10 4l5.5 5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg><span className="btn-text">Send</span>
          </PrimaryButton>
        )}
      </div>
    </form>
  );
}

/**
 * The conversation: replies, the Ask box and the starter questions.
 * `scroll` keeps the log in its own scrolling area that follows the newest
 * line, for the dock; on the sandbox page the log simply grows.
 */
export function ChatThread({ chat, onGuide }: { chat: CreatureChat; onGuide?: (id: Destination) => void }) {
  const scroll = !!onGuide;
  const logRef = useRef<HTMLOListElement>(null);
  const { lines, busy, last } = chat;
  const retryAt = last?.retryAt ?? 0;
  const [now, setNow] = useState(Date.now);
  const remaining = Math.ceil((retryAt - now) / 1000);
  useEffect(() => {
    if (!retryAt) return;
    setNow(Date.now());
    const timer = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= retryAt) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);

  // Follow the newest line, unless the visitor has scrolled up to read.
  useEffect(() => {
    const log = logRef.current;
    if (!scroll || !log) return;
    if (log.scrollHeight - log.scrollTop - log.clientHeight < 140) log.scrollTop = log.scrollHeight;
  }, [scroll, lines]);

  useEffect(() => {
    const log = logRef.current;
    if (scroll && log && chat.ready) log.scrollTop = log.scrollHeight;
  }, [scroll, chat.ready]);

  return (
    <div className={`thread${scroll ? ' thread-scroll' : ''}`}>
      <p className="sr-only" aria-live="polite">{busy ? (chat.mood === 'think' ? 'Thinking.' : 'Answering.') : chat.heard}</p>
      <ol className="thread-log" ref={logRef} tabIndex={scroll ? 0 : undefined} aria-label={scroll ? 'Conversation' : undefined}>
        {lines.map((line) => {
          if (scroll && line.id === 0) return null;
          const typing = line.done === false;
          return (
            <li key={line.id} className={`bubble bubble-${line.role}`}>
              {/* Screen readers hear a reply once, when it's complete, from the live line above. */}
              {line.role === 'you' ? <p>{line.text}</p> : line.text || line.shown ? <p><Rich text={line.shown ?? line.text} /></p> : null}
              {!typing && line.fallback ? (
                <div className="bubble-foot">
                  <p className="bubble-note">{line.fallback === 'limited' ? 'Rate limit · Saved answer' : 'Offline · Saved answer'}</p>
                  {line.id === last?.id && !busy && line.fallback === 'limited' && (
                    <button type="button" className="text-btn" disabled={remaining > 0} onClick={() => chat.retry(line.id)}>
                      {remaining > 0 ? `Retry in ${remaining}s` : 'Retry live'}
                    </button>
                  )}
                </div>
              ) : null}
              {line.stopped || line.failed || line.interrupted ? (
                <div className="bubble-foot">
                  {/* A dropped reply with no words already says so; the label is for partial ones. */}
                  {line.stopped || line.interrupted || line.text !== TROUBLE ? (
                    <p className="bubble-note">{line.stopped ? 'Stopped' : line.interrupted ? 'Interrupted' : 'Reply dropped'}</p>
                  ) : null}
                  {line.id === last?.id && !busy && chat.canTalk ? (
                    <button type="button" className="btn btn-retry" onClick={() => chat.retry(line.id)}>
                      <span className="retry-glyph" aria-hidden="true">↻</span>Retry
                    </button>
                  ) : null}
                </div>
              ) : null}
              {!typing && line.links && line.links.length > 0 ? (
                <p className="bubble-links">
                  {line.links.map((l) => (
                    <a key={l.href} href={l.href} {...(l.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}>{l.text}</a>
                  ))}
                </p>
              ) : null}
              {onGuide && !typing && line.role === 'creature' && line.destination && !line.failed && !line.interrupted && !line.stopped && (
                <button className="guide-action" type="button" disabled={busy} onClick={() => line.destination && onGuide(line.destination)}>
                  {destinations[line.destination].action} <span aria-hidden="true">→</span>
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <Composer chat={chat} onAsk={chat.ask} dock={scroll} />
      <ShareControls chat={chat}/>
      {!scroll && <ul className="starters">
        {STARTERS.map((s) => (
          <li key={s}><button type="button" className="btn" disabled={busy || !chat.canTalk} onClick={() => chat.ask(s)}>{s}</button></li>
        ))}
      </ul>}
    </div>
  );
}

function ShareControls({chat}:{chat:CreatureChat}) {
  const s = chat.sharing;
  if (!s.available && !s.hasCopy && !s.notice) return null;
  return <div className="share-controls">
    <details>
      <summary>{s.active ? 'Sharing new replies with John' : 'Chat privacy · Sharing off'}</summary>
      <p>Groq processes live questions. You can also share new questions and replies with John for up to 30 days to improve Zee. Avoid sensitive details. Delete the shared copy here before closing this tab. Start over only clears local history and pauses sharing.</p>
      {s.available && <button type="button" className="text-btn" disabled={s.pending || chat.busy}
        onClick={s.active ? s.stop : s.start}>{s.active ? 'Stop sharing' : 'Share new exchanges with John'}</button>}
      {s.hasCopy && <button type="button" className="text-btn" disabled={s.pending || chat.busy} onClick={s.forget}>Delete shared copy</button>}
    </details>
    <span role="status">{s.notice}</span>
  </div>;
}
