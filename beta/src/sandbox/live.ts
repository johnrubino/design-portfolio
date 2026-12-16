/**
 * Asks /api/creature and hands back the reply as it arrives. When the endpoint
 * isn't there (local dev without a key, a static preview, an outage or a rate
 * limit) it returns 'offline' before any text, and the page answers from the
 * scripted replies in reply.ts instead.
 */
export interface Turn {
  role: 'user' | 'assistant';
  content: string;
}

export type LiveResult = 'live' | 'offline';

const ENDPOINT = '/api/creature';

export async function streamReply(turns: Turn[], onText: (chunk: string) => void, signal: AbortSignal): Promise<LiveResult> {
  if (import.meta.env.MODE === 'artifact') return 'offline';
  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: turns }),
      signal,
    });
  } catch (err) {
    if (signal.aborted) throw err;
    return 'offline';
  }
  if (!res.ok || !res.body || !(res.headers.get('content-type') ?? '').startsWith('text/plain')) return 'offline';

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
  return any ? 'live' : 'offline';
}
