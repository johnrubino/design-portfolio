/**
 * The creature remembers the conversation, and whether he has already arrived,
 * for as long as the tab is open: sessionStorage, so it stays in this tab, ends
 * when the tab closes, and only recent turns are sent when asking a question.
 *
 * toSaved/fromSaved are pure (and tested); the load/save helpers only guard
 * the storage calls, which can throw in some private modes or when full.
 */
import { isDestination, type Destination } from './guide';
import { safeHref } from './links';
import type { AgentLink } from './reply';

interface ReplyDetails {
  retryAt?: number;
  destination?: Destination;
  fallback?: 'limited' | 'offline';
}

export interface Line extends ReplyDetails {
  id: number;
  role: 'you' | 'creature';
  /** Everything received so far. */
  text: string;
  /** The part already written out. Missing means the whole line is visible. */
  shown?: string;
  /** False while the reply is still arriving or being written out. */
  done?: boolean;
  /** Links from the scripted replies. Live replies carry theirs inline. */
  links?: AgentLink[];
  /** The visitor stopped this reply partway (it may be empty if he was still thinking). */
  stopped?: boolean;
  /** The reply dropped: the connection or the host failed. */
  failed?: boolean;
  /** The visitor left the page before the reply finished. */
  interrupted?: boolean;
}

type Note = 'stopped' | 'failed' | 'interrupted';

export interface Saved extends ReplyDetails {
  role: 'you' | 'creature';
  text: string;
  links?: AgentLink[];
  note?: Note;
}

export const CONVERSATION_KEY = 'creature:conversation:v1';
export const VISIT_KEY = 'creature:visit:v1';
export const DOCK_KEY = 'creature:dock:v1';
/** Lines kept: enough to scroll back through, small enough to stay quick. */
export const MAX_SAVED = 40;
const MAX_TEXT = 4000;

function noteOf(line: Line): Note | undefined {
  if (line.stopped) return 'stopped';
  if (line.failed) return 'failed';
  if (line.interrupted) return 'interrupted';
  return undefined;
}

/**
 * What to keep of a conversation (without the opening line, id 0). A reply
 * still being written is kept as far as it got and marked interrupted; a
 * question he hadn't started on gets an empty interrupted reply, so it can be retried.
 */
export function toSaved(lines: Line[]): Saved[] {
  const out: Saved[] = [];
  for (const line of lines) {
    if (line.id === 0) continue;
    if (line.done === false) {
      const kept = (line.shown ?? line.text).trimEnd();
      out.push({ role: line.role, text: kept ? `${kept}…` : '', note: 'interrupted' });
      continue;
    }
    const note = noteOf(line);
    out.push({
      role: line.role,
      text: line.text,
      ...(line.links?.length ? { links: line.links } : {}),
      ...(note ? { note } : {}),
      ...(line.destination && !note ? { destination: line.destination } : {}),
      ...(line.fallback ? { fallback: line.fallback } : {}),
      ...(line.retryAt ? { retryAt: line.retryAt } : {}),
    });
  }
  if (out[out.length - 1]?.role === 'you') out.push({ role: 'creature', text: '', note: 'interrupted' });
  return out.slice(-MAX_SAVED);
}

function isLink(v: unknown): v is AgentLink {
  return !!v && typeof (v as AgentLink).text === 'string' && typeof (v as AgentLink).href === 'string' && !!safeHref((v as AgentLink).href);
}

/** Lines from storage, numbered from 1. Anything malformed means a fresh start. */
export function fromSaved(raw: string | null): Line[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const lines: Line[] = [];
  for (const item of data.slice(-MAX_SAVED)) {
    const s = item as Saved;
    if (!s || (s.role !== 'you' && s.role !== 'creature') || typeof s.text !== 'string') return [];
    const line: Line = { id: lines.length + 1, role: s.role, text: s.text.slice(0, MAX_TEXT) };
    if (s.role === 'creature' && !s.note && isDestination(s.destination)) line.destination = s.destination;
    if (s.fallback === 'limited' || s.fallback === 'offline') line.fallback = s.fallback;
    if (line.fallback === 'limited' && typeof s.retryAt === 'number' && Number.isFinite(s.retryAt)) line.retryAt = s.retryAt;
    if (s.role === 'creature' && Array.isArray(s.links)) line.links = s.links.filter(isLink).slice(0, 4);
    if (s.note === 'stopped') line.stopped = true;
    if (s.note === 'failed') line.failed = true;
    if (s.note === 'interrupted') line.interrupted = true;
    lines.push(line);
  }
  return lines;
}

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function loadConversation(): Line[] {
  try {
    return fromSaved(storage()?.getItem(CONVERSATION_KEY) ?? null);
  } catch {
    return [];
  }
}

export function saveConversation(lines: Line[]) {
  try {
    const saved = toSaved(lines);
    if (saved.length) storage()?.setItem(CONVERSATION_KEY, JSON.stringify(saved));
    else storage()?.removeItem(CONVERSATION_KEY);
  } catch {
    /* memory is a nicety; the chat works without it */
  }
}

/** Where he was when the visitor last saw him: here, or gone home on the saucer. */
export function loadVisit(): 'here' | 'gone' | null {
  try {
    const v = storage()?.getItem(VISIT_KEY);
    return v === 'here' || v === 'gone' ? v : null;
  } catch {
    return null;
  }
}

export function saveVisit(visit: 'here' | 'gone') {
  try {
    storage()?.setItem(VISIT_KEY, visit);
  } catch {
    /* ignore */
  }
}

/** Whether the dock was open on the last page, so it reopens on this one. */
export function loadDockOpen(): boolean {
  try {
    return storage()?.getItem(DOCK_KEY) === 'open';
  } catch {
    return false;
  }
}

export function saveDockOpen(open: boolean) {
  try {
    storage()?.setItem(DOCK_KEY, open ? 'open' : 'closed');
  } catch {
    /* ignore */
  }
}
