import { describe, expect, it } from 'vitest';
import { ROUTES } from '../routes';
import { answer } from './reply';

describe('sandbox agent', () => {
  it('stays out of the site bar', () => {
    expect(ROUTES.find((r) => r.id === 'sandbox')?.nav).toBe(false);
    expect(ROUTES.filter((r) => r.nav !== false).map((r) => r.id)).toEqual([
      'home', 'labs', 'about', 'writing', 'board', 'resume',
    ]);
  });

  it('answers from the public pages', () => {
    expect(answer('who are you').say).toContain('sandbox creature');
    expect(answer('What is he working on?').say).toContain('Bank of New York');
    expect(answer('how does he use AI').say).toContain('orchestrates');
    expect(answer('what has he written').links?.[0].href).toContain('substack.com');
    expect(answer('how do I reach him').links?.map((l) => l.text)).toEqual(['Email', 'LinkedIn', 'Substack']);
    expect(answer('tell me about Colllective').say).toContain('Colllective');
    expect(answer('').say).toContain('Ask');
  });

  it('does not treat email as a question about AI', () => {
    expect(answer('what is his email').say).toContain('email');
    expect(answer('what is his email').say).not.toContain('orchestrates');
  });

  it('says when it does not know', () => {
    expect(answer('what is the weather in oslo').say).toContain('don’t have that');
  });
});
