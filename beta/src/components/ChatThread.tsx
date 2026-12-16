import { useEffect, useId, useRef } from 'react';
import { pieces } from '../sandbox/links';
import { STARTERS, TROUBLE, type CreatureChat } from '../sandbox/useCreatureChat';
import { Creature } from './Creature';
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
        <Creature mood={chat.mood} visit={chat.visit} onVisitDone={chat.setVisit} />
      </div>
    </div>
  );
}

/**
 * The conversation: replies, the Ask box and the starter questions.
 * `scroll` keeps the log in its own scrolling area that follows the newest
 * line, for the dock; on the sandbox page the log simply grows.
 */
export function ChatThread({ chat, scroll = false }: { chat: CreatureChat; scroll?: boolean }) {
  const askId = useId();
  const logRef = useRef<HTMLOListElement>(null);
  const { lines, busy, last, draft, mood } = chat;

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
      <p className="sr-only" aria-live="polite">{busy ? '' : chat.heard}</p>
      <ol className="thread-log" ref={logRef} tabIndex={scroll ? 0 : undefined} aria-label={scroll ? 'Conversation' : undefined}>
        {lines.map((line) => {
          const typing = line.done === false;
          return (
            <li key={line.id} className={`bubble bubble-${line.role}`}>
              {/* Screen readers hear a reply once, when it's complete, from the live line above. */}
              {line.text || line.shown ? <p><Rich text={line.shown ?? line.text} /></p> : null}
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
            </li>
          );
        })}
      </ol>
      <form
        className="ask"
        onSubmit={(e) => {
          e.preventDefault();
          chat.ask(draft);
        }}
      >
        <div className="ask-head">
          <label className="sec" htmlFor={askId}>Ask</label>
          {lines.length > 1 && !busy ? (
            <button type="button" className="text-btn" onClick={chat.startOver}>Start over</button>
          ) : null}
        </div>
        <div className="ask-row">
          <input
            ref={chat.inputRef}
            id={askId}
            value={draft}
            maxLength={800}
            autoComplete="off"
            onChange={(e) => chat.setDraft(e.target.value)}
            onFocus={() => { if (mood === 'idle') chat.setMood('listen'); }}
            onBlur={() => { if (mood === 'listen') chat.setMood('idle'); }}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && busy) {
                e.preventDefault();
                chat.stop();
              }
            }}
          />
          {/* One button that swaps, so focus stays on it. preventDefault keeps a
              Stop click from submitting once it has turned back into Send. */}
          {busy ? (
            <button
              key="send"
              className="btn btn-dark"
              type="button"
              aria-label="Stop answering"
              onClick={(e) => {
                e.preventDefault();
                chat.stop();
              }}
            >
              <span className="stop-glyph" aria-hidden="true" />Stop
            </button>
          ) : (
            <button key="send" className="btn btn-dark" type="submit">Send</button>
          )}
        </div>
      </form>
      <ul className="starters">
        {STARTERS.map((s) => (
          <li key={s}><button type="button" className="btn" onClick={() => chat.ask(s)}>{s}</button></li>
        ))}
      </ul>
    </div>
  );
}
