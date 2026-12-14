/**
 * Mind board: John's log of inspiration and favourite tools.
 *
 * To log something, add an item to BOARD.items. Each item becomes a bubble;
 * clicking a bubble opens its details.
 *
 * ALL COPY IS PLACEHOLDER until John writes it. Tools are seeded from the
 * tools he has already written about on Design Thinker (HOW_I_AI.tools), each
 * linked to that essay. Inspiration is empty slots for him to fill.
 * TODO(john): confirm which tools are favourites, write the notes, add inspiration.
 */
import { HOW_I_AI } from './home';
import type { LineId } from './lines';

export type BoardGroupId = 'tools' | 'inspiration';

export interface BoardItem {
  id: string;
  title: string;
  group: BoardGroupId;
  /** Why it's on the board. In John's words. */
  note: string;
  link?: { text: string; href: string };
  /** An empty slot John hasn't filled yet. */
  placeholder?: boolean;
}

export const BOARD = {
  // TODO(john): the intro under the page title.
  intro: '[Placeholder · John to write a line on what this board is]',
  hint: 'Drag to explore. Select a bubble to open it.',
  groups: [
    { id: 'tools', title: 'Tools', line: 'ppr' },
    { id: 'inspiration', title: 'Inspiration', line: 'labs' },
  ] as { id: BoardGroupId; title: string; line: LineId }[],
  items: [
    ...HOW_I_AI.tools.map((t): BoardItem => ({
      id: t.text.toLowerCase().replace(/\W+/g, '-'),
      title: t.text,
      group: 'tools',
      note: '[Placeholder · John to write why this one stays in the stack]',
      link: { text: 'Where I wrote about it', href: t.href },
    })),
    ...Array.from({ length: 8 }, (_, i): BoardItem => ({
      id: `inspiration-${i + 1}`,
      title: `Inspiration ${i + 1}`,
      group: 'inspiration',
      note: '[Placeholder · John to add: what it is, why it stays with you, and a link]',
      placeholder: true,
    })),
  ],
};
