import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET, POST } from '../case.js';

const post = (body, ip = '1.1.1.1') => POST(new Request('https://x.test/api/case', {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(body),
}));
const get = (query, cookie) => GET(new Request(`https://x.test/api/case?${query}`, { headers: cookie ? { cookie } : {} }));

afterEach(() => vi.unstubAllEnvs());

describe('case-study deep dives', () => {
  it('stay locked when no password is set', async () => {
    vi.stubEnv('CASE_STUDY_PASSWORD', '');
    expect((await post({ slug: 'fowa', password: 'x' })).status).toBe(503);
    expect((await get('slug=fowa')).status).toBe(503);
  });

  it('open with the password, then by cookie, with their images', async () => {
    vi.stubEnv('CASE_STUDY_PASSWORD', 'open sesame');
    expect((await get('slug=fowa')).status).toBe(401);
    expect((await post({ slug: 'fowa', password: 'nope' })).status).toBe(401);
    const ok = await post({ slug: 'fowa', password: ' open sesame ' });
    expect(ok.status).toBe(200);
    const doc = await ok.json();
    expect(doc.title).toBe('Designing for a System in Transition');
    const cookie = ok.headers.get('set-cookie');
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Secure/);
    expect(cookie).not.toContain('open sesame');
    const pair = cookie.split(';')[0];
    expect((await get('slug=fowa', pair)).status).toBe(200);
    const img = doc.blocks.find(b => b.type === 'figure').src;
    const pic = await get(`slug=fowa&img=${img}`, pair);
    expect(pic.headers.get('content-type')).toBe('image/webp');
    expect((await pic.arrayBuffer()).byteLength).toBeGreaterThan(1000);
    // Only listed images, never a path.
    expect((await get('slug=fowa&img=../../case.js', pair)).status).toBe(404);
    expect((await get('slug=nope', pair)).status).toBe(404);
    // A new password signs everyone out.
    vi.stubEnv('CASE_STUDY_PASSWORD', 'changed');
    expect((await get('slug=fowa', pair)).status).toBe(401);
  });

  it('slows down guessing', async () => {
    vi.stubEnv('CASE_STUDY_PASSWORD', 'open sesame');
    const codes = [];
    for (let i = 0; i < 12; i++) codes.push((await post({ slug: 'fowa', password: 'guess' + i }, '9.9.9.9')).status);
    expect(codes.slice(0, 10).every(c => c === 401)).toBe(true);
    expect(codes.at(-1)).toBe(429);
  });
});
