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
 * Portfolios.
 *
 * DRAFT: the board intro, the region names and every card's `note` were
 * drafted by Claude at John's request (Dec 2026), from what each item is and
 * the themes he writes about. They are a starting point in his voice, not his
 * words. TODO(john): rewrite any of them, and move items between regions.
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
export type BoardKind = 'tool' | 'link';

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
  /** A preview image: the site's own share image, saved at build time (src/assets/board/<id>.webp). */
  image?: string;
  /** An empty slot John hasn't filled yet. */
  placeholder?: boolean;
}

const GROUPS: { id: BoardGroupId; title: string; line: LineId }[] = [
  { id: 'tools', title: 'Tools', line: 'ppr' },
  { id: 'inspiration', title: 'Inspiration', line: 'labs' },
  { id: 'portfolios', title: 'Portfolios', line: 'write' },
];
// DRAFT region names (see the note at the top).
const REGION_NAMES: Record<BoardGroupId, [string, string][]> = {
  tools: [['code', 'Design to code'], ['agents', 'AI agents'], ['craft', 'Craft references']],
  inspiration: [['patterns', 'Patterns for AI'], ['look', 'AI’s look & history'], ['practice', 'Craft & practice']],
  portfolios: [['ai', 'AI-native builders'], ['fintech', 'Fintech & high stakes'], ['staff', 'Staff & platform']],
};
const REGIONS: BoardRegion[] = GROUPS.flatMap((g) => REGION_NAMES[g.id].map(([key, title]): BoardRegion => ({ id: `${g.id}-${key}`, group: g.id, title })));

/** Where each card sits, and the DRAFT line on why it's on the board. */
const PLACE: Record<string, [region: string, note: string]> = {
  // Tools
  'figma-mcp': ['tools-code', 'Keeps AI working inside the design system: the agent reads the real file, not a screenshot.'],
  'figma-make': ['tools-code', 'For working inside the system: quick, clickable ideas straight from the frames.'],
  'claude-design': ['tools-code', 'New enough that I wrote up first impressions the week it dropped.'],
  lovable: ['tools-code', 'Where I took a Figma plugin from idea to working, as a designer.'],
  codex: ['tools-agents', 'For inventing outside the system, when an idea is easier to show in code than to draw.'],
  devin: ['tools-agents', 'Hand it a well-scoped task and let it run: closer to a teammate than a tool.'],
  'gemini-gems': ['tools-agents', 'Proof that a well set-up Gem can carry real UX research work.'],
  'tools-impeccable': ['tools-agents', 'Gives coding agents a design vocabulary, so their UI starts closer to the bar.'],
  'tools-design-engineer-craft': ['tools-craft', 'The small rules that separate finished from almost finished, in one place.'],
  'tools-details-that-make-interfaces-feel-better': ['tools-craft', 'A reminder that polish is a stack of tiny, deliberate decisions.'],
  'tools-refero-styles': ['tools-craft', 'Real sites broken down into tokens: a fast way to study how systems are built.'],
  'tools-just-a-design-list': ['tools-craft', 'Unranked, so studios are found by their work instead of their reach.'],
  'tools-kombai-gallery': ['tools-craft', 'A deep well of real UI to pull from when a pattern needs a reference.'],
  'tools-ui-feed': ['tools-craft', 'A steady feed of interface ideas to scroll before starting something new.'],
  // Inspiration
  'inspiration-anatomy-of-ai-input': ['inspiration-patterns', 'The prompt box looks simple. This shows how much design sits inside it.'],
  'inspiration-ai-interaction-atlas': ['inspiration-patterns', 'A shared vocabulary for AI interactions, the kind design and engineering need to agree on.'],
  'inspiration-elements-tool-ui': ['inspiration-patterns', 'Concrete parts for the hard bits of AI products: reasoning, tool calls and approvals.'],
  'inspiration-the-ai-interface-museum': ['inspiration-look', 'Perspective: how we’ve talked to machines before, and what stuck.'],
  'inspiration-aesthetics-of-ai': ['inspiration-look', 'A look at the visual language AI products keep landing on.'],
  'inspiration-designing-google-for-the-ai-era': ['inspiration-look', 'How a brand that size rethinks its identity when the product changes underneath it.'],
  'inspiration-craft-is-untouchable': ['inspiration-practice', 'A good counterweight to the worry that AI makes craft matter less.'],
  'inspiration-ui-style-guides': ['inspiration-practice', 'Design systems have a long history, and it’s worth learning from.'],
  'inspiration-portfolio-tips': ['inspiration-practice', 'Short, direct advice worth rereading before touching any portfolio.'],
  // Portfolios
  'portfolios-zui-chen': ['portfolios-ai', 'Builds what he designs, with AI work in finance close to my own world.'],
  'portfolios-tom-johnson': ['portfolios-ai', 'Shows AI-native product work through small, interactive pieces instead of long case studies.'],
  'portfolios-samuel-lo': ['portfolios-ai', 'The portfolio is itself an experiment, which says more than a case study could.'],
  'portfolios-leah-kim': ['portfolios-ai', 'Leads with outcomes and keeps them short: a good model for showing AI-first work.'],
  'portfolios-jessica-hsu': ['portfolios-fintech', 'High-stakes, information-rich products: the same territory as wealth and clearing work.'],
  'portfolios-sean-curran': ['portfolios-fintech', 'Tags each project by design and development, a clear way to show range.'],
  'portfolios-konrad-marzec-mr-march': ['portfolios-fintech', 'AI inside a trading product, a close cousin of the advisor tools I design.'],
  'portfolios-alice-zhao': ['portfolios-fintech', 'Agentic UX and design systems at financial firms, a path close to mine.'],
  'portfolios-serg-zorin': ['portfolios-staff', 'Platform work like billing and payments, shown clearly despite how invisible it usually is.'],
  'portfolios-ben-roach': ['portfolios-staff', 'One sentence of positioning, then the work. Hard to do, easy to read.'],
};

const domain = (href: string) => new URL(href).hostname.replace(/^www\./, '');
/** A resource as a card. Its region and note come from PLACE. */
const fromResource = (group: BoardGroupId) => (r: Resource): BoardItem => ({
  id: `${group}-${r.title.toLowerCase().replace(/\W+/g, '-').replace(/^-|-$/g, '')}`,
  title: r.title,
  kind: group === 'tools' ? 'tool' : 'link',
  group,
  region: '',
  note: '',
  about: r.about,
  source: r.source,
  link: { text: `Visit ${domain(r.href)}`, href: r.href },
});

const REAL: BoardItem[] = [
  ...HOW_I_AI.tools.map((t): BoardItem => ({
    id: t.text.toLowerCase().replace(/\W+/g, '-'),
    title: t.text,
    kind: 'tool',
    group: 'tools',
    region: '',
    note: '',
    link: { text: 'Where I wrote about it', href: t.href },
  })),
  ...RESOURCE_TOOLS.map(fromResource('tools')),
  ...RESOURCE_INSPIRATION.map(fromResource('inspiration')),
  ...RESOURCE_PORTFOLIOS.map(fromResource('portfolios')),
];

/**
 * Preview images, by item id: each site's own share (Open Graph) image,
 * fetched once and saved as a small WebP in src/assets/board. An item with no
 * file there shows its initials instead. TODO(john): add or swap any image by
 * dropping <id>.webp in that folder.
 */
for (const it of REAL) {
  const place = PLACE[it.id];
  if (!place) throw new Error(`Mind board: no region for "${it.id}". Add it to PLACE.`);
  [it.region, it.note] = place;
}
// In region order, so each region's cards follow PLACE.
REAL.sort((a, b) => REGIONS.findIndex((r) => r.id === a.region) - REGIONS.findIndex((r) => r.id === b.region));

const IMAGES = import.meta.glob<string>('../assets/board/*.webp', { eager: true, import: 'default' });
for (const it of REAL) {
  const src = IMAGES[`../assets/board/${it.id}.webp`];
  if (src) it.image = src;
}

export const BOARD = {
  // DRAFT intro (see the note at the top).
  intro: 'A running map of the tools, references and portfolios shaping how I design, especially for AI.',
  hint: 'Select an island or pinch to zoom in. Drag or scroll to move around. Escape steps back out.',
  groups: GROUPS,
  regions: REGIONS,
  items: REAL,
};
