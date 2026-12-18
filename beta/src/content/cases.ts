/**
 * Case studies, as on the hiring link (the old hiring.html), in two layers:
 * - the public trailer: the same sections, headings and side-nav titles, with
 *   chosen passages word for word (src/content/teasers/<slug>.json, built by
 *   scripts/build-teaser.py);
 * - the full study behind the case-study password (api/case.js), never in
 *   the page.
 * Client firm names stay out of the trailer.
 */
import fowaTeaser from './teasers/fowa.json';
import legacyForm from '../assets/cases/fowa/legacy-form.webp';
import todoList from '../assets/cases/fowa/todo-list.webp';
import collapsing from '../assets/cases/fowa/collapsing-stepper.webp';
import type { CaseBlock } from '../components/CaseBlocks';
import type { LineId } from './lines';

export interface CaseSection {
  id: string;
  nav: string;
  icon: string;
  title: string;
  part?: { label: string; title: string };
  lead?: string;
  facts?: boolean;
  blocks: CaseBlock[];
  /** What else this section holds in the full study. */
  more?: string;
}

export interface CaseStudy {
  slug: string;
  line: LineId;
  name: string;
  sub: string;
  status: string;
  facts: { label: string; value: string }[];
  sections: CaseSection[];
  deep: { title: string; text: string };
}

type TeaserFigure = { type: 'figure'; asset: string; alt: string; caption?: string; w: number; h: number };
type Teaser = { sections: (Omit<CaseSection, 'blocks'> & { blocks: (CaseBlock | TeaserFigure)[] })[] };

/** Point each public image at its built file. */
function teaser(t: Teaser, assets: Record<string, string>): CaseSection[] {
  return t.sections.map((s) => ({
    ...s,
    blocks: s.blocks.map((b) => ('asset' in b ? { ...b, src: assets[b.asset] } : b)) as CaseBlock[],
  }));
}

export const FOWA: CaseStudy = {
  slug: 'fowa',
  line: 'fowa',
  name: 'Future of Wealth Advisory',
  sub: 'Bank of New York · Wealth Services',
  status: 'NDA',
  // The hiring link's project table, word for word.
  facts: [
    { label: 'My role', value: 'Product Designer — I owned the New Account Opening design end-to-end and designed the collapsing stepper pattern for Asset Movement' },
    { label: 'Team', value: '2 Studio Designers, Design Lead, Product Partners, User Research Team' },
    { label: 'Timeline', value: '~8 months' },
    { label: 'Outcome', value: 'Validated, development-ready designs for both workflows — documented and staged for implementation as the platform consolidation roadmap advances' },
  ],
  sections: teaser(fowaTeaser as Teaser, { 'legacy-form': legacyForm, 'todo-list': todoList, 'collapsing-stepper': collapsing }),
  deep: {
    title: 'Read the full case study',
    text: 'This is a preview. The full study has every section in full: the research, explorations, validation findings and the reasoning behind each decision, with the original screens. It’s under NDA, so it’s behind a password.',
  },
};

export const CASES = { fowa: FOWA } as const;
export type CaseSlug = keyof typeof CASES;
