import { useRef } from 'react';
import { ChatThread, CreatureRig } from '../components/ChatThread';
import { Page } from '../components/Page';
import { useCreatureChat } from '../sandbox/useCreatureChat';
import '../styles/sandbox.css';

/** A sandbox: the creature thinks, then the light inside him answers. */
export function Sandbox() {
  const chat = useCreatureChat();
  const stageRef = useRef<HTMLDivElement>(null);

  return (
    <Page id="sandbox">
      <p className="lede">Ask Zee about John’s work, life on Zetara or the finer points of button design.</p>
      <div className="sandbox" onPointerMove={(e) => chat.lookFrom(stageRef.current, e.clientX, e.clientY)}>
        <div className="stage" ref={stageRef}>
          <CreatureRig chat={chat} />
          <p className="stage-note">{chat.note}</p>
          <div className="stage-actions">
            <button type="button" className="btn" disabled={chat.visit === 'arrive' || chat.visit === 'leave'} onClick={chat.fly}>
              {chat.visit === 'gone' ? 'Bring him back' : 'Send him off'}
            </button>
          </div>
        </div>
        <ChatThread chat={chat} />
      </div>
    </Page>
  );
}
