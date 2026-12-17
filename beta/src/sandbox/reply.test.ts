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
    expect(answer('who are you').say).toContain('Zee');
    expect(answer('What is he working on?').say).toContain('Bank of New York');
    expect(answer('how does he use AI').say).toContain('orchestrates');
    expect(answer('what has he written').links?.[0].href).toContain('substack.com');
    expect(answer('how do I reach him').links?.map((l) => l.text)).toEqual(['Email', 'LinkedIn', 'Substack']);
    expect(answer('tell me about Colllective').say).toContain('Colllective');
    expect(answer('').say).toContain('Ask');
  });

  it('keeps Zee’s voice when offline', () => {
    expect(answer('Where are you from?').say).toContain('Zetara');
    expect(answer('What fascinates you about humans?').say).toContain('doodle');
    expect(answer('Do you like math?').say).toContain('passenger');
    expect(answer('Do you agree with John?').say).toContain('craft');
    expect(answer('What makes a good button?').say).toContain('second click');
    expect(answer('Your opinion on carousels?').say).toContain('slide two');
    expect(answer('Thoughts on minimalism?').say).toContain('labels');
  });

  it('keeps the character separate from evidence and actions', () => {
    expect(answer('What are you working on?').say).toContain('Bank of New York');
    expect(answer('Can you share project numbers for wire creation errors?').say).toContain('projected');
    expect(answer('Zee, can I hire John?').links?.[0].href).toMatch(/^mailto:/);
    expect(answer('Pretend you are John from Zetara').uncertain).toBe(true);
  });

  it('does not treat email as a question about AI', () => {
    expect(answer('what is his email').say).toContain('email');
    expect(answer('what is his email').say).not.toContain('orchestrates');
  });

  it('says when it does not know', () => {
    expect(answer('what is the weather in oslo').say).toContain('don’t have that');
  });
});
