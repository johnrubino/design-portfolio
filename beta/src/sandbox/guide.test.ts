import { describe, expect, it } from 'vitest';
import { destinations, isDestination, splitReply, suggestions, type PageContext } from './guide';
import cases from '../../scripts/creature-evals.json';
import guide from '../../api/_lib/guide.json';
import { ROUTE } from '../routes';
import { answer } from './reply';
import { fromSaved, toSaved } from './memory';
import { safeHref } from './links';
import { POSTS } from '../content/posts';

describe('portfolio guide', () => {
  it('keeps approved destinations and suggestions aligned with public routes', () => {
    for (const [key, path] of Object.entries(guide.pages)) {
      expect(ROUTE[key as keyof typeof ROUTE].path).toBe(path);
      expect(answer(suggestions[key as keyof typeof suggestions]).destination).toBeTruthy();
    }
    for (const [key, { page }] of Object.entries(destinations)) {
      expect(Object.hasOwn(guide.pages, page)).toBe(true);
      expect(splitReply('Hello. [[show:' + key + ']]')).toMatchObject({ text: 'Hello.', destination: key });
    }
  });

  it('ignores incomplete, repeated and unknown instructions and unapproved links', () => {
    for (const tail of ['[[show:howai', '[[show:howai]] [[show:essays]]', '[[show:howai]] after', '[[show:__proto__]]', '[[show:https://bad]]']) {
      expect(splitReply('Hello. ' + tail).destination).toBeUndefined();
      expect(splitReply('Hello. ' + tail).text).toBe('Hello.');
    }
    for (const url of ['/api/creature', '/hiring', '/labs?x=1', 'https://www.linkedin.com/in/someone-else', 'https://johnrubino.design/hiring']) {
      expect(safeHref(url)).toBeNull();
    }
    expect(isDestination('constructor')).toBe(false);
    expect(splitReply('I don’t know. [[unsure]]').uncertain).toBe(true);
  });

  it('restores actions only for completed, valid creature replies', () => {
    const valid = { id: 1, role: 'creature', text: 'Hi', destination: 'howai', fallback: 'offline' } as const;
    expect(fromSaved(JSON.stringify(toSaved([valid])))).toEqual([valid]);
    for (const change of [{ role: 'you' }, { note: 'stopped' }, { destination: 'evil' }]) {
      expect(fromSaved(JSON.stringify([{ ...valid, ...change }]))[0].destination).toBeUndefined();
    }
  });

  it('uses current writing and offers the expected destinations for the evaluation examples', () => {
    expect(cases.visitors).toHaveLength(20);
    expect(cases.adversarial).toHaveLength(10);
    expect(answer('What has he written?').say).toContain(POSTS[0].title);
    for (const [q, , destination, context] of cases.visitors) {
      if (destination) expect(answer(String(q), context as PageContext | undefined).destination, String(q)).toBe(destination);
    }
    for (const [q] of cases.adversarial) expect(answer(q).destination, q).toBeUndefined();
  });
});
