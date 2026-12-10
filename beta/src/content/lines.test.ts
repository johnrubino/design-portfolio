import { describe, expect, it } from 'vitest';
import { LINE, LINE_IDS } from './lines';

describe('line data', () => {
  it('keeps the fixed codes and accent colours', () => {
    expect(LINE_IDS.map((id) => LINE[id].code)).toEqual(['FoWA', 'FPL', 'PPR', 'Labs', 'W']);
    expect(LINE_IDS.map((id) => LINE[id].colour)).toEqual(['#FF6B4A', '#E8A317', '#5B8CFF', '#B57BFF', '#D4C09A']);
  });

  it('names every line and gives it an icon', () => {
    for (const id of LINE_IDS) {
      expect(LINE[id].name.length).toBeGreaterThan(0);
      expect(LINE[id].icon).toBeTruthy();
    }
  });
});
