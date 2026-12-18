// /api/case: the full case studies, behind one password (portfolio plan 1.1).
//
// The public trailer for each case study is an ordinary page. The deep dive,
// its words and its images, lives only here, in api/_lib/deep/, and is sent
// only to a visitor who knows the password. A correct password sets a cookie
// for 30 days, so the deep dive opens again without asking. Changing the
// password signs everyone out.
//
//   CASE_STUDY_PASSWORD   required; without it the deep dives stay locked (503)
//
//   POST /api/case                 { slug, password }  → the deep dive, and the cookie
//   GET  /api/case?slug=fowa       with the cookie     → the deep dive
//   GET  /api/case?slug=fowa&img=x with the cookie     → one of its images
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import fowa from './_lib/deep/fowa.json' with { type: 'json' };
import { tooManyGuesses } from './_lib/rate-limit.js';

const DEEP = { fowa };
const COOKIE = 'jr_case';
const NO_STORE = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow, noarchive' };

function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...NO_STORE, ...headers } });
}

const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

// The cookie holds a signature of the password, never the password itself.
const ticket = (password) => createHmac('sha256', password).update('case-study-v1').digest('base64url');

function signedIn(request, password) {
  const cookie = request.headers.get('cookie') ?? '';
  const value = cookie.split(/;\s*/).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  return !!value && same(value, ticket(password));
}

function deep(slug) {
  return typeof slug === 'string' && Object.hasOwn(DEEP, slug) ? DEEP[slug] : null;
}

export async function POST(request) {
  const password = process.env.CASE_STUDY_PASSWORD;
  if (!password) return json(503, { error: 'locked' });
  let body;
  try { body = await request.json(); } catch { return json(400, { error: 'bad request' }); }
  const doc = deep(body?.slug);
  if (!doc) return json(404, { error: 'not found' });
  if (typeof body.password !== 'string' || !same(body.password.trim(), password)) {
    const wait = await tooManyGuesses(request);
    return wait ? json(429, { error: 'wait' }, { 'Retry-After': String(wait) }) : json(401, { error: 'wrong password' });
  }
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return json(200, doc, {
    'Set-Cookie': `${COOKIE}=${ticket(password)}; Path=/api/case; Max-Age=2592000; HttpOnly; SameSite=Lax${secure}`,
  });
}

export async function GET(request) {
  const password = process.env.CASE_STUDY_PASSWORD;
  if (!password) return json(503, { error: 'locked' });
  const url = new URL(request.url);
  const doc = deep(url.searchParams.get('slug'));
  if (!doc) return json(404, { error: 'not found' });
  if (!signedIn(request, password)) return json(401, { error: 'password needed' });
  const img = url.searchParams.get('img');
  if (img === null) return json(200, doc);
  // Only files the deep dive itself lists, so no path can be asked for.
  if (!doc.blocks.some(b => b.type === 'figure' && b.src === img)) return json(404, { error: 'not found' });
  const bytes = await readFile(new URL(`./_lib/deep/${doc.slug}/${img}`, import.meta.url));
  return new Response(bytes, { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'private, max-age=86400', 'X-Robots-Tag': 'noindex' } });
}
