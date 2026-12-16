// /api/creature: the creature's replies, streamed as plain text.
//
// It calls any OpenAI-compatible chat completions API. The default is the
// open-weight gpt-oss-20b (Apache 2.0) on Groq; set CREATURE_API_BASE and
// CREATURE_MODEL to move to another host or model, including your own vLLM,
// llama.cpp or Ollama server. The key stays here, never in the browser.
//
//   CREATURE_API_KEY           required; without it the endpoint answers 503
//                              and the page uses its scripted replies
//   CREATURE_API_BASE          default https://api.groq.com/openai/v1
//   CREATURE_MODEL             default openai/gpt-oss-20b
//   CREATURE_REASONING_EFFORT  default "low" for gpt-oss models; "" to omit
//   CREATURE_PER_VISITOR       questions per visitor per 10 minutes (default 20)
//   CREATURE_PER_DAY           questions per day across the site (default 2000)
//   KV_REST_API_URL / _TOKEN   optional Upstash or Vercel KV for shared limits
import { readConversation, sseToText } from './_lib/chat.js';
import { SYSTEM_PROMPT } from './_lib/creature-prompt.js';
import { overLimit } from './_lib/rate-limit.js';

export const maxDuration = 30;

const DEFAULT_BASE = 'https://api.groq.com/openai/v1';
const DEFAULT_MODEL = 'openai/gpt-oss-20b';

function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });
}

export async function POST(request) {
  const key = process.env.CREATURE_API_KEY;
  if (!key) return json(503, { error: 'offline' });

  const type = request.headers.get('content-type') ?? '';
  if (!type.includes('application/json')) return json(415, { error: 'send JSON' });

  let body;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'invalid JSON' });
  }
  const convo = readConversation(body);
  if (convo.error) return json(400, { error: convo.error });

  const wait = await overLimit(request);
  if (wait) return json(429, { error: 'busy' }, { 'Retry-After': String(wait) });

  const model = process.env.CREATURE_MODEL || DEFAULT_MODEL;
  const effort = process.env.CREATURE_REASONING_EFFORT ?? (model.includes('gpt-oss') ? 'low' : '');
  const base = (process.env.CREATURE_API_BASE || DEFAULT_BASE).replace(/\/+$/, '');

  let upstream;
  try {
    upstream = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.5,
        max_tokens: 700,
        ...(effort ? { reasoning_effort: effort } : {}),
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...convo.turns],
      }),
      signal: request.signal,
    });
  } catch (err) {
    console.error('[creature] upstream unreachable', err?.message ?? err);
    return json(502, { error: 'upstream unreachable' });
  }
  if (!upstream.ok || !upstream.body) {
    console.error('[creature] upstream error', upstream.status, (await upstream.text().catch(() => '')).slice(0, 300));
    // The host's own limit (e.g. Groq's tokens per minute): say so, and when to retry.
    if (upstream.status === 429) {
      return json(429, { error: 'busy' }, { 'Retry-After': upstream.headers.get('retry-after') ?? '30' });
    }
    return json(502, { error: 'upstream error' });
  }

  return new Response(sseToText(upstream.body), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
      'X-Creature-Model': model,
    },
  });
}
