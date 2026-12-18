import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { guideFlight } from '../sandbox/flight';
import { activityQuestion } from '../content/activity';
import { destinations, suggestions, type Destination, type PortfolioPage } from '../sandbox/guide';
import { loadDockOpen, saveDockOpen } from '../sandbox/memory';
import { clamp, reducedMotion, useCreatureChat } from '../sandbox/useCreatureChat';
import { ChatThread, Composer, CreatureRig } from './ChatThread';
import { OPEN_GUIDE } from './SiteBar';
import '../styles/dock.css';

function ToolIcon({ reset = false }: { reset?: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d={reset ? 'M3 3v5h5M3 8a7 7 0 1 1 1 6' : 'M5 5l10 10M15 5L5 15'}
        stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

type Surface = 'closed' | 'greeting' | 'compose' | 'thread';

export function Dock({ route, navigate }: {
  route: PortfolioPage;
  navigate: (page: PortfolioPage, signal: AbortSignal) => void;
}) {
  const chat = useCreatureChat(route);
  const panelId = useId();
  const greetingId = useId();
  const suggestion = useRef<HTMLButtonElement>(null);
  const [surface, setSurface] = useState<Surface>('closed');
  const [flight, setFlight] = useState<Destination | null>(null);
  const root = useRef<HTMLElement>(null);
  const launch = useRef<HTMLButtonElement>(null);
  const avatar = useRef<HTMLDivElement>(null);
  const focus = useRef(false);
  const hasThread = chat.lines.length > 1;
  const open = surface !== 'closed';
  const away = chat.visit === 'gone';

  // Internal page changes keep this component mounted. Restore only at initial hydration.
  useEffect(() => {
    if (chat.ready && loadDockOpen() && hasThread && !away) setSurface('thread');
  }, [chat.ready]);

  useLayoutEffect(() => {
    if (!focus.current) return;
    focus.current = false;
    const target = surface === 'closed' ? launch : surface === 'greeting' ? suggestion : chat.inputRef;
    // On phones he waits out of sight while closed, so focus goes back to the bar's Ask button.
    const askInBar = surface === 'closed' && launch.current && !launch.current.checkVisibility?.({ visibilityProperty: true })
      ? document.querySelector<HTMLElement>('.bar-ask') : null;
    (askInBar ?? target.current)?.focus({ preventScroll: true });
  }, [surface, chat.inputRef]);

  useLayoutEffect(() => {
    if (!flight || !avatar.current) return;
    return guideFlight({
      page: route, avatar: avatar.current, face: chat.face, id: flight, navigate,
      finish: () => { chat.face(0, 0); setFlight(null); },
    });
  }, [flight, route, navigate]);

  useEffect(() => {
    if (open || flight || reducedMotion() || chat.mood !== 'idle') return;
    let frame = 0;
    const move = (e: PointerEvent) => {
      if (frame || e.pointerType === 'touch') return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = launch.current?.getBoundingClientRect();
        if (r) chat.face(clamp((e.clientX - r.left - r.width / 2) / (innerWidth / 2)),
          clamp((e.clientY - r.top - r.height / 2) / (innerHeight / 2)));
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(frame); };
  }, [open, flight, chat.mood]);

  useEffect(() => {
    const view = window.visualViewport;
    const el = root.current;
    if (!view || !el || !open) return;
    const fit = () => {
      el.style.setProperty('--keyboard', Math.max(0, innerHeight - view.height - view.offsetTop) + 'px');
      el.style.setProperty('--visible', view.height + 'px');
    };
    fit();
    view.addEventListener('resize', fit);
    view.addEventListener('scroll', fit);
    return () => {
      view.removeEventListener('resize', fit);
      view.removeEventListener('scroll', fit);
      el.style.removeProperty('--keyboard');
      el.style.removeProperty('--visible');
    };
  }, [open]);

  useEffect(() => {
    if (surface !== 'greeting' && surface !== 'compose') return;
    const dismiss = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) {
        chat.setMood('idle');
        chat.face(0, 0);
        setSurface('closed');
      }
    };
    window.addEventListener('pointerdown', dismiss);
    return () => window.removeEventListener('pointerdown', dismiss);
  }, [surface]);

  const show = (next: Surface) => {
    if (away || chat.visit === 'arrive') chat.setVisit('here');
    if (next === 'greeting' && !reducedMotion()) chat.face(-0.8, -0.6);
    if (next === 'closed' && !chat.busy) {
      if (chat.mood === 'listen') chat.setMood('idle');
      chat.face(0, 0);
    }
    focus.current = true;
    setSurface(next);
    saveDockOpen(next === 'thread');
  };
  // The phone bar's Ask button opens him the same way the corner launcher does.
  const openFromBar = useRef(() => {});
  openFromBar.current = () => {
    if (!open && !flight) show(hasThread ? 'thread' : chat.draft ? 'compose' : 'greeting');
  };
  useEffect(() => {
    const listener = () => openFromBar.current();
    window.addEventListener(OPEN_GUIDE, listener);
    return () => window.removeEventListener(OPEN_GUIDE, listener);
  }, []);
  const submit = (text: string) => {
    if (!text.trim() || chat.busy) return;
    chat.ask(text);
    show('thread');
  };
  const guide = (id: Destination) => {
    if (chat.busy || flight) return;
    chat.cancelPending();
    chat.setMood('idle');
    saveDockOpen(false);
    setSurface('closed');
    setFlight(id);
  };

  return (
    <aside id="portfolio-guide" ref={root} className="cdock" data-state={surface} data-flight={flight ?? undefined}
      aria-label="Ask about John" onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.defaultPrevented || !open) return;
        e.preventDefault();
        if (chat.busy) chat.stop();
        else show('closed');
      }}>
      {chat.ready && (
        <div ref={avatar} className="cdock-avatar" aria-hidden="true">
          <CreatureRig chat={flight ? { ...chat, mood: 'navigate' } : chat} />
        </div>
      )}
      {surface !== 'thread' && !flight && (
        <button ref={launch} type="button" className="cdock-launch" aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-label={away ? 'Bring him back' : open ? 'Close the greeting' : hasThread ? 'Resume the chat' : 'Ask the creature about John'}
          onClick={() => show(open ? 'closed' : hasThread ? 'thread' : chat.draft ? 'compose' : 'greeting')}>
          {away && <span>Bring him back</span>}
        </button>
      )}
      {(surface === 'greeting' || surface === 'compose') && (
        <section id={panelId} className="cdock-bubble" role="dialog" aria-labelledby={greetingId}>
          <p id={greetingId} className="cdock-greeting">
            <strong>I’m Zee, John’s AI studio companion.</strong>
            What are you curious about?
          </p>
          {surface === 'greeting' ? (
            <>
              <button ref={suggestion} type="button" className="cdock-suggestion" onClick={() => submit(suggestions[route])}>
                <span>{suggestions[route]}</span> <span aria-hidden="true">→</span>
              </button>
              <button type="button" className="cdock-suggestion" onClick={() => submit(activityQuestion)}>
                <span>{activityQuestion}</span> <span aria-hidden="true">→</span>
              </button>
              <button type="button" className="cdock-custom" onClick={() => show('compose')}>Ask your own question</button>
            </>
          ) : <Composer chat={chat} onAsk={submit} compact />}
        </section>
      )}
      {hasThread && (
        <section id={panelId} className="cdock-panel" role="dialog" aria-label="Ask about John"
          inert={surface !== 'thread'} onPointerMove={e => chat.lookFrom(avatar.current, e.clientX, e.clientY)}>
          <header className="cdock-head">
            <button className="cdock-icon" type="button" aria-label="Start over" title="Start over"
              onClick={() => { chat.startOver(); show('greeting'); }}><ToolIcon reset /></button>
            <button className="cdock-icon" type="button" aria-label="Close the chat" title="Close"
              onClick={() => show('closed')}><ToolIcon /></button>
          </header>
          <ChatThread chat={chat} onGuide={guide} />
        </section>
      )}
      <p className="sr-only" role="status">{flight ? 'Opening ' + destinations[flight].title : ''}</p>
    </aside>
  );
}
