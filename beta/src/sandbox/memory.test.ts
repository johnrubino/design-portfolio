import { describe, expect, it } from 'vitest';
import { fromSaved, MAX_SAVED, toSaved, type Line } from './memory';

const OPENING: Line = { id: 0, role: 'creature', text: 'Hello.' };

describe('toSaved', () => {
  it('keeps finished lines with their links and notes, without the opening', () => {
    const lines: Line[] = [
      OPENING,
      { id: 1, role: 'you', text: 'What has he written?' },
      { id: 2, role: 'creature', text: 'Design Thinker.', done: true, links: [{ text: 'Read', href: '/writing' }] },
      { id: 3, role: 'you', text: 'More?' },
      { id: 4, role: 'creature', text: 'He…', done: true, stopped: true },
    ];
    expect(toSaved(lines)).toEqual([
      { role: 'you', text: 'What has he written?' },
      { role: 'creature', text: 'Design Thinker.', links: [{ text: 'Read', href: '/writing' }] },
      { role: 'you', text: 'More?' },
      { role: 'creature', text: 'He…', note: 'stopped' },
    ]);
  });

  it('keeps a reply cut off by leaving as far as it got, marked interrupted', () => {
    const typing: Line[] = [OPENING, { id: 1, role: 'you', text: 'Hi' }, { id: 2, role: 'creature', text: 'Hello there, I', shown: 'Hello', done: false }];
    expect(toSaved(typing).at(-1)).toEqual({ role: 'creature', text: 'Hello…', note: 'interrupted' });
  });

  it('gives a question he had not started on an empty interrupted reply', () => {
    expect(toSaved([OPENING, { id: 1, role: 'you', text: 'Hi' }])).toEqual([
      { role: 'you', text: 'Hi' },
      { role: 'creature', text: '', note: 'interrupted' },
    ]);
  });

  it('keeps only the most recent lines', () => {
    const many: Line[] = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, role: i % 2 ? 'creature' : 'you', text: `${i}`, done: true }));
    const saved = toSaved(many);
    expect(saved).toHaveLength(MAX_SAVED);
    expect(saved.at(-1)?.text).toBe('99');
  });
});

describe('fromSaved', () => {
  it('round-trips a conversation, numbered from 1', () => {
    const lines: Line[] = [
      { id: 1, role: 'you', text: 'Hi' },
      { id: 2, role: 'creature', text: '', interrupted: true },
    ];
    expect(fromSaved(JSON.stringify(toSaved(lines)))).toEqual(lines);
  });

  it('starts fresh on anything malformed', () => {
    for (const raw of [null, '', 'not json', '{}', '[{"role":"system","text":"x"}]', '[{"role":"you"}]']) {
      expect(fromSaved(raw)).toEqual([]);
    }
  });

  it('drops links that are not text and href', () => {
    const raw = JSON.stringify([{ role: 'creature', text: 'x', links: [{ text: 'ok', href: '/' }, { href: 5 }, null] }]);
    expect(fromSaved(raw)[0].links).toEqual([{ text: 'ok', href: '/' }]);
  });
});
