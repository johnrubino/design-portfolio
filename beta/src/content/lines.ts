/**
 * The five bodies of work. Each keeps a small accent colour (used by the intro's
 * pill words and the 3D icons) and a short code from the original line map.
 */
export type LineId = 'fowa' | 'fpl' | 'ppr' | 'labs' | 'write';

export const LINE_IDS: LineId[] = ['fowa', 'fpl', 'ppr', 'labs', 'write'];

export type IconId = 'case' | 'lab' | 'essay' | 'about' | 'time' | 'progress' | 'arrow' | 'mail' | 'prev' | 'next' | 'close';

export interface LineInfo {
  id: LineId;
  /** Short code from the original line map. */
  code: string;
  colour: string;
  /** Full name. */
  name: string;
  icon: IconId;
}

export const ESSAY_URL = 'https://johnrubino.substack.com/p/figma-isnt-always-the-starting-line';

export const LINE: Record<LineId, LineInfo> = {
  fowa: {
    id: 'fowa', code: 'FoWA', colour: '#FF6B4A', name: 'Future of Wealth Advisory',
    icon: 'case',
  },
  fpl: {
    id: 'fpl', code: 'FPL', colour: '#E8A317', name: 'Fully Paid Lending',
    icon: 'case',
  },
  ppr: {
    id: 'ppr', code: 'PPR', colour: '#5B8CFF', name: 'Purple Panda Rentals',
    icon: 'case',
  },
  labs: {
    id: 'labs', code: 'Labs', colour: '#B57BFF', name: 'Colllective Design',
    icon: 'lab',
  },
  write: {
    id: 'write', code: 'W', colour: '#D4C09A', name: 'Figma isn’t always the starting line',
    icon: 'essay',
  },
};

