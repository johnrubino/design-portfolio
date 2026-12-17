import { afterEach, describe, expect, it, vi } from 'vitest';
import { streamReply } from './live';

const ASK = [{ role: 'user' as const, content: 'hi' }];

function serve(res: Response | Error) {
  vi.stubGlobal('fetch', vi.fn(async () => {
    if (res instanceof Error) throw res;
    return res;
  }));
}

afterEach(() => vi.unstubAllGlobals());

describe('streamReply', () => {
  it('streams the reply text', async () => {
    serve(new Response('Hello there.', { headers: { 'content-type': 'text/plain; charset=utf-8' } }));
    const got: string[] = [];
    await expect(streamReply(ASK, (t) => got.push(t), new AbortController().signal)).resolves.toBe('live');
    expect(got.join('')).toBe('Hello there.');
  });

  it('goes offline (scripted replies) when the endpoint is missing or unset', async () => {
    for (const status of [404, 503]) {
      serve(new Response('{}', { status, headers: { 'content-type': 'application/json' } }));
      await expect(streamReply(ASK, () => {}, new AbortController().signal)).resolves.toBe('offline');
    }
    serve(new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } }));
    await expect(streamReply(ASK, () => {}, new AbortController().signal)).resolves.toBe('offline');
  });

  it('distinguishes a rate limit from static preview', async () => {
    const now = Date.now();
    serve(new Response('{}', { status: 429, headers: { 'Retry-After': '12.5' } }));
    const result = await streamReply(ASK, () => {}, new AbortController().signal);
    expect(typeof result === 'object' && result.retryAt).toBeGreaterThanOrEqual(now + 12500);
  });

  it('throws (Retry) on no connection, a host error, or a stream that breaks partway', async () => {
    serve(new TypeError('Failed to fetch'));
    await expect(streamReply(ASK, () => {}, new AbortController().signal)).rejects.toThrow('no connection');

    serve(new Response('{}', { status: 502, headers: { 'content-type': 'application/json' } }));
    await expect(streamReply(ASK, () => {}, new AbortController().signal)).rejects.toThrow('502');

    // The first read gets words; the next one finds the connection gone.
    let reads = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(c) {
        reads += 1;
        if (reads === 1) c.enqueue(new TextEncoder().encode('He designs'));
        else c.error(new Error('connection reset'));
      },
    });
    serve(new Response(body, { headers: { 'content-type': 'text/plain' } }));
    const got: string[] = [];
    await expect(streamReply(ASK, (t) => got.push(t), new AbortController().signal)).rejects.toThrow('connection reset');
    expect(got.join('')).toBe('He designs');
  });
});
