// Keeps the model bill and abuse small. Uses Upstash / Vercel KV over REST when
// KV_REST_API_URL and KV_REST_API_TOKEN are set (shared across instances);
// otherwise a per-instance memory count, which is only a soft guard.
import { createHash } from 'node:crypto';

const PER_VISITOR = { max: Number(process.env.CREATURE_PER_VISITOR ?? 20), seconds: 600 };
const PER_DAY = { max: Number(process.env.CREATURE_PER_DAY ?? 2000), seconds: 86400 };

const memory = new Map();

async function bump(key, seconds) {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (url && token) {
    try {
      const r = await fetch(`${url}/pipeline`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify([['INCR', key], ['EXPIRE', key, String(seconds)]]),
      });
      const out = await r.json();
      const n = Number(out?.[0]?.result);
      if (Number.isFinite(n)) return n;
    } catch {
      /* fall back to memory */
    }
  }
  const now = Date.now();
  const hit = memory.get(key);
  if (!hit || hit.until < now) {
    memory.set(key, { n: 1, until: now + seconds * 1000 });
    return 1;
  }
  hit.n += 1;
  return hit.n;
}

function visitorId(request) {
  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
    || request.headers.get('x-real-ip')
    || 'unknown';
  return createHash('sha256').update(ip).digest('base64url').slice(0, 16);
}

/** Null when the request may go ahead, or how many seconds to wait. */
export async function overLimit(request) {
  const now = Math.floor(Date.now() / 1000);
  const visitor = `creature:v:${visitorId(request)}:${Math.floor(now / PER_VISITOR.seconds)}`;
  if (await bump(visitor, PER_VISITOR.seconds) > PER_VISITOR.max) return PER_VISITOR.seconds - (now % PER_VISITOR.seconds);
  const day = `creature:day:${Math.floor(now / PER_DAY.seconds)}`;
  if (await bump(day, PER_DAY.seconds) > PER_DAY.max) return PER_DAY.seconds - (now % PER_DAY.seconds);
  return null;
}

/** Wrong case-study passwords: 10 per visitor per 10 minutes. Null, or seconds to wait. */
export async function tooManyGuesses(request) {
  const now = Math.floor(Date.now() / 1000);
  const key = `case:guess:${visitorId(request)}:${Math.floor(now / 600)}`;
  return await bump(key, 600) > 10 ? 600 - (now % 600) : null;
}
