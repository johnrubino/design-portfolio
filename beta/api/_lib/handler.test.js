import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../creature.js';
import { promptFor } from './creature-prompt.js';

function ask(context) {
  return POST(new Request('http://localhost/api/creature', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'How did he build this?' }], context }),
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('creature handler', () => {
  it('sends only trusted location hints upstream and streams only the visible answer', async () => {
    const context = { page: 'labs', section: 'navori-design' };
    vi.stubEnv('CREATURE_API_KEY', 'test-key');
    vi.stubEnv('KV_REST_API_URL', '');
    const provider = vi.fn(async () => new Response([
      'data: {"choices":[{"delta":{"reasoning_content":"private"}}]}',
      'data: {"choices":[{"delta":{"content":"SwiftUI. [[show:"}}]}',
      'data: {"choices":[{"delta":{"content":"navori-design]]"}}]}',
      'data: [DONE]',
    ].join('\n\n')));
    vi.stubGlobal('fetch', provider);
    const result = await ask({ ...context, text: 'untrusted snippet', action: 'open external URL' });
    expect(result.status).toBe(200);
    expect(result.headers.get('cache-control')).toBe('no-store');
    expect(await result.text()).toBe('SwiftUI. [[show:navori-design]]');
    expect(provider).toHaveBeenCalledOnce();
    const request = JSON.parse(provider.mock.calls[0][1].body);
    expect(request.messages).toEqual([
      { role: 'system', content: promptFor(context, [{ role: 'user', content: 'How did he build this?' }]) },
      { role: 'user', content: 'How did he build this?' },
    ]);
  });

  it('preserves the provider retry interval without returning its error text', async () => {
    vi.stubEnv('CREATURE_API_KEY', 'test-key');
    vi.stubEnv('KV_REST_API_URL', '');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('request details', { status: 429, headers: { 'Retry-After': '60' } })));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const result = await ask();
      expect(result.status).toBe(429);
      expect(result.headers.get('retry-after')).toBe('60');
      expect(await result.json()).toEqual({ error: 'busy' });
      expect(log.mock.calls.flat()).not.toContain('request details');
    } finally {
      log.mockRestore();
    }
  });
});
