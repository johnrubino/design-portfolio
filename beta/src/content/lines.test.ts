import { describe, expect, it } from 'vitest';
import { ESSAY_URL, LINE, LINE_IDS } from './lines';

describe('line data', () => {
  it('keeps the fixed codes and accent colours', () => {
    expect(LINE_IDS.map((id) => LINE[id].code)).toEqual(['FoWA', 'FPL', 'PPR', 'Labs', 'W']);
    expect(LINE_IDS.map((id) => LINE[id].colour)).toEqual(['#FF6B4A', '#E8A317', '#5B8CFF', '#B57BFF', '#D4C09A']);
  });

  it('points in-page items at "Every stop" rows and the essay at Substack', () => {
    for (const id of LINE_IDS) {
      const { href, external } = LINE[id];
      if (external) expect(href).toBe(ESSAY_URL);
      else expect(href).toMatch(/^#stop-/);
    }
  });

  it('gives every item a hover card', () => {
    for (const id of LINE_IDS) {
      expect(LINE[id].card.title.length).toBeGreaterThan(0);
      expect(LINE[id].card.text.length).toBeGreaterThan(0);
    }
  });
});
