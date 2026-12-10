/**
 * The five bodies of work. The sidebar, the phone strip, the hover card and the
 * "Every stop" rows all read from here. Each keeps a small accent colour and a
 * short code from the original line map.
 */
export type LineId = 'fowa' | 'fpl' | 'ppr' | 'labs' | 'write';

export const LINE_IDS: LineId[] = ['fowa', 'fpl', 'ppr', 'labs', 'write'];

export type IconId = 'case' | 'lab' | 'essay' | 'about' | 'time' | 'progress' | 'arrow';

export interface LineInfo {
  id: LineId;
  /** Short code, shown in the sidebar and the phone strip. */
  code: string;
  colour: string;
  /** Full name, used as the link name for screen readers. */
  name: string;
  /** One-line descriptor (the "The lines" legend that showed it was removed; kept for reuse). */
  legend: string;
  icon: IconId;
  /** Where the sidebar item goes. In-page anchors point at "Every stop" rows. */
  href: string;
  external?: boolean;
  /** Hover card beside the sidebar. */
  card: { kind: string; title: string; text: string; status?: { icon: IconId; text: string } };
}

export const ESSAY_URL = 'https://johnrubino.substack.com/p/figma-isnt-always-the-starting-line';

export const LINE: Record<LineId, LineInfo> = {
  fowa: {
    id: 'fowa', code: 'FoWA', colour: '#FF6B4A', name: 'Future of Wealth Advisory',
    legend: 'Future of Wealth Advisory · account opening, asset movement',
    icon: 'case', href: '#stop-fowa',
    card: {
      kind: 'Case study', title: 'Future of Wealth Advisory',
      text: 'Reimagined account opening and asset movement workflows for a platform consolidation.',
      status: { icon: 'case', text: 'BNY Pershing · NDA' },
    },
  },
  fpl: {
    id: 'fpl', code: 'FPL', colour: '#E8A317', name: 'Fully Paid Lending',
    legend: 'Fully Paid Lending · liquidity for clients, kept compliant',
    icon: 'case', href: '#stop-fpl',
    card: {
      kind: 'Case study', title: 'Fully Paid Lending',
      text: 'Streamlined the program so advisors can unlock liquidity for clients while staying compliant.',
      status: { icon: 'case', text: 'BNY Pershing · NDA' },
    },
  },
  ppr: {
    id: 'ppr', code: 'PPR', colour: '#5B8CFF', name: 'Purple Panda Rentals',
    legend: 'Purple Panda Rentals · founder project, student rentals',
    icon: 'case', href: '#stop-ppr',
    card: {
      kind: 'Case study + Labs', title: 'Purple Panda Rentals',
      text: 'A rental platform for college students; mobile app from research to validated prototypes.',
      status: { icon: 'progress', text: 'Founder project · In progress' },
    },
  },
  labs: {
    id: 'labs', code: 'Labs', colour: '#B57BFF', name: 'Colllective Design',
    legend: 'Colllective Design · AI-native studio I advise',
    icon: 'lab', href: '#stop-labs',
    card: {
      kind: 'Labs · Advisor', title: 'Colllective Design',
      text: 'AI-native product and brand studio: venture design, product strategy and 0-to-1 products.',
    },
  },
  write: {
    id: 'write', code: 'W', colour: '#D4C09A', name: 'Figma isn’t always the starting line',
    legend: 'Design Thinker, essays on design and AI',
    icon: 'essay', href: ESSAY_URL, external: true,
    card: {
      kind: 'Design Thinker · Latest', title: 'Figma isn’t always the starting line',
      text: 'Two skills for working with AI — inside the system, and inventing outside it.',
      status: { icon: 'time', text: 'Sep 29, 2026' },
    },
  },
};

