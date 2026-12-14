/**
 * Mind board: John's log of inspiration and favourite tools.
 *
 * The board zooms in three levels: islands (BOARD.groups), then the regions
 * inside an island (BOARD.regions), then the items in a region, floating as
 * cards. To log something, add an item to BOARD.items with its region.
 *
 * Tools are seeded from the tools he has written about on Design Thinker
 * (HOW_I_AI.tools), each linked to that essay, then the design resources from
 * his UX Design Weekly picks (board-resources.ts), as are Inspiration and
 * Portfolios. Each card's `note` is John's words and stays a placeholder until
 * he writes it. Region names are placeholders, and which items sit in which
 * region is only a starting split.
 * TODO(john): write the notes, name the regions and move items between them.
 */
import { RESOURCE_INSPIRATION, RESOURCE_PORTFOLIOS, RESOURCE_TOOLS, type Resource } from './board-resources';
import { HOW_I_AI } from './home';
import type { LineId } from './lines';

export type BoardGroupId = 'tools' | 'inspiration' | 'portfolios';

export interface BoardRegion {
  id: string;
  /** The island it sits in. */
  group: BoardGroupId;
  title: string;
  /** A name John hasn't written yet. */
  placeholder?: boolean;
}

/** How an item looks as a small floating card. */
export type BoardKind = 'tool' | 'image' | 'note' | 'list' | 'chat' | 'link';

export interface BoardItem {
  id: string;
  kind: BoardKind;
  title: string;
  group: BoardGroupId;
  region: string;
  /** Why it's on the board. In John's words. */
  note: string;
  link?: { text: string; href: string };
  /** What it is, in a line (from the source, not John). */
  about?: string;
  /** Where it was found. */
  source?: string;
  /** An empty slot John hasn't filled yet. */
  placeholder?: boolean;
  /** A stand-in so the board can be browsed before it's full. */
  filler?: boolean;
}

const GROUPS: { id: BoardGroupId; title: string; line: LineId }[] = [
  { id: 'tools', title: 'Tools', line: 'ppr' },
  { id: 'inspiration', title: 'Inspiration', line: 'labs' },
  { id: 'portfolios', title: 'Portfolios', line: 'write' },
];
// TODO(john): name these.
const REGIONS: BoardRegion[] = GROUPS.flatMap((g) => [1, 2, 3].map((n): BoardRegion => ({
  id: `${g.id}-${n}`, group: g.id, title: `[${g.title} sub-group ${n} · to name]`, placeholder: true,
})));

const NOTE = '[Placeholder · John to write why this one is on the board]';
const domain = (href: string) => new URL(href).hostname.replace(/^www\./, '');
/** A resource as a card, dealt round its island's regions in order. */
const fromResource = (group: BoardGroupId, offset = 0) => (r: Resource, i: number): BoardItem => ({
  id: `${group}-${r.title.toLowerCase().replace(/\W+/g, '-').replace(/^-|-$/g, '')}`,
  title: r.title,
  kind: group === 'tools' ? 'tool' : 'link',
  group,
  region: `${group}-${((i + offset) % 3) + 1}`,
  note: NOTE,
  about: r.about,
  source: r.source,
  link: { text: `Visit ${domain(r.href)}`, href: r.href },
});

const REAL: BoardItem[] = [
  ...HOW_I_AI.tools.map((t, i): BoardItem => ({
    id: t.text.toLowerCase().replace(/\W+/g, '-'),
    title: t.text,
    kind: 'tool',
    group: 'tools',
    region: `tools-${(i % 3) + 1}`,
    note: '[Placeholder · John to write why this one stays in the stack]',
    link: { text: 'Where I wrote about it', href: t.href },
  })),
  ...RESOURCE_TOOLS.map(fromResource('tools', HOW_I_AI.tools.length)),
  ...RESOURCE_INSPIRATION.map(fromResource('inspiration')),
  ...RESOURCE_PORTFOLIOS.map(fromResource('portfolios')),
];

/**
 * FILLER: blank stand-in cards that top each region up to a dozen, so the
 * zoomed-in view can be browsed before the board is full. They show only
 * blank shapes and no content, and they thin out on their own as real items
 * are added. TODO(john): set REGION_SIZE to 0 to drop them.
 */
const REGION_SIZE = 12;
const FILLER_KINDS: BoardKind[] = ['image', 'note', 'list', 'chat', 'link', 'image'];
let fillerNo = 0;
const FILLER: BoardItem[] = REGIONS.flatMap((r) => {
  const real = REAL.filter((it) => it.region === r.id).length;
  return Array.from({ length: Math.max(0, REGION_SIZE - real) }, (_, j): BoardItem => {
    fillerNo++;
    return {
      id: `filler-${fillerNo}`,
      kind: FILLER_KINDS[(j + fillerNo) % FILLER_KINDS.length],
      title: `Filler ${fillerNo}`,
      group: r.group,
      region: r.id,
      note: '[Filler · a stand-in so the board can be browsed. Replace or delete.]',
      placeholder: true,
      filler: true,
    };
  });
});

export const BOARD = {
  // TODO(john): the intro under the page title.
  intro: '[Placeholder · John to write a line on what this board is]',
  hint: 'Select an island or pinch to zoom in. Drag or scroll to move around. Escape steps back out.',
  groups: GROUPS,
  regions: REGIONS,
  items: [...REAL, ...FILLER],
};
