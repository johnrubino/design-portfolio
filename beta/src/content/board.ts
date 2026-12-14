/**
 * Mind board: John's log of inspiration and favourite tools.
 *
 * The board zooms in three levels: islands (BOARD.groups), then the regions
 * inside an island (BOARD.regions), then the items in a region, floating as
 * cards. To log something, add an item to BOARD.items with its region.
 *
 * ALL COPY IS PLACEHOLDER until John writes it. Tools are seeded from the
 * tools he has already written about on Design Thinker (HOW_I_AI.tools), each
 * linked to that essay. Inspiration is empty slots for him to fill.
 * Region names are placeholders, and which items sit in which region is only a
 * starting split.
 * TODO(john): confirm which tools are favourites, write the notes, add inspiration,
 * name the regions and move items between them.
 */
import { HOW_I_AI } from './home';
import type { LineId } from './lines';

export type BoardGroupId = 'tools' | 'inspiration';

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
  /** An empty slot John hasn't filled yet. */
  placeholder?: boolean;
  /** A stand-in so the board can be browsed before it's full. */
  filler?: boolean;
}

/**
 * FILLER: stand-in cards, a dozen per region, so the zoomed-in view can be
 * browsed (dragged, scrolled, brought forward) before the board is full. They
 * show only blank shapes, the kinds of card the board will hold, and no content.
 * TODO(john): delete FILLER (or lower FILLER_PER_REGION) as real items arrive.
 */
const FILLER_PER_REGION = 12;
const FILLER_KINDS: BoardKind[] = ['image', 'note', 'list', 'chat', 'link', 'image'];
const REGIONS: BoardRegion[] = [
  ...[1, 2, 3].map((n): BoardRegion => ({ id: `tools-${n}`, group: 'tools', title: `[Tools sub-group ${n} · to name]`, placeholder: true })),
  ...[1, 2, 3].map((n): BoardRegion => ({ id: `inspiration-${n}`, group: 'inspiration', title: `[Inspiration sub-group ${n} · to name]`, placeholder: true })),
];
let fillerNo = 0;
const FILLER: BoardItem[] = REGIONS.flatMap((r) => Array.from({ length: FILLER_PER_REGION }, (_, j): BoardItem => {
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
}));

export const BOARD = {
  // TODO(john): the intro under the page title.
  intro: '[Placeholder · John to write a line on what this board is]',
  hint: 'Select an island or pinch to zoom in. Drag or scroll to move around. Escape steps back out.',
  groups: [
    { id: 'tools', title: 'Tools', line: 'ppr' },
    { id: 'inspiration', title: 'Inspiration', line: 'labs' },
  ] as { id: BoardGroupId; title: string; line: LineId }[],
  // TODO(john): name these.
  regions: REGIONS,
  items: [
    ...HOW_I_AI.tools.map((t, i): BoardItem => ({
      id: t.text.toLowerCase().replace(/\W+/g, '-'),
      title: t.text,
      kind: 'tool',
      group: 'tools',
      region: `tools-${(i % 3) + 1}`,
      note: '[Placeholder · John to write why this one stays in the stack]',
      link: { text: 'Where I wrote about it', href: t.href },
    })),
    ...Array.from({ length: 8 }, (_, i): BoardItem => ({
      id: `inspiration-${i + 1}`,
      title: `Inspiration ${i + 1}`,
      kind: 'image',
      group: 'inspiration',
      region: `inspiration-${(i % 3) + 1}`,
      note: '[Placeholder · John to add: what it is, why it stays with you, and a link]',
      placeholder: true,
    })),
    ...FILLER,
  ],
};
