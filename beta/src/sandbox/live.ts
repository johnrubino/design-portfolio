import type { PageContext } from './guide';

/**
 * Asks /api/creature and hands back the reply as it arrives.
 *
 * - 'offline' (before any text): the endpoint isn't there or can't take the
 *   question right now (no key or static preview). The page
 *   answers from the scripted replies in reply.ts instead.
 * - Throws: the reply dropped (no connection, a host error, or the stream broke
 *   partway). The page shows what arrived and offers Retry.
 */
export interface Turn {
  role: 'user' | 'assistant';
  content: string;
}

export type LiveResult = 'live' | 'offline' | { retryAt: number };

const ENDPOINT = '/api/creature';

export async function streamReply(turns: Turn[], onText: (chunk: string) => void, signal: AbortSignal, context?: PageContext): Promise<LiveResult> {
  if (import.meta.env.MODE === 'artifact') return 'offline';
  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: turns, context }),
      signal,
    });
  } catch (err) {
    if (signal.aborted) throw err;
    throw new Error('no connection');
  }
  if (res.status === 429) {
    const value = res.headers.get('retry-after')?.trim() || '30';
    const now = Date.now();
    const time = /^\d+(\.\d+)?$/.test(value) ? now + Math.ceil(Number(value) * 1000) : Date.parse(value);
    return { retryAt: Number.isFinite(time) ? Math.max(now, time) : now + 30000 };
  }
  if ([404, 405, 503].includes(res.status)) return 'offline';
  if (!res.ok || !res.body) throw new Error(`creature answered ${res.status}`);
  // A host that serves the site's HTML for unknown paths isn't the endpoint.
  if (!(res.headers.get('content-type') ?? '').startsWith('text/plain')) return 'offline';

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let any = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const text = decoder.decode(value, { stream: true });
    if (text) {
      any = true;
      onText(text);
    }
  }
  const tail = decoder.decode();
  if (tail) {
    any = true;
    onText(tail);
  }
  if (!any) throw new Error('empty response');
  return 'live';
}
