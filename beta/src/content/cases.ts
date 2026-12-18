/**
 * Case studies: the public trailer for each project (portfolio plan Phase 3).
 * Every trailer follows the same eight parts, in this order:
 *   1 problem and stakes · 2 final design · 3 my role · 4 insights → decisions
 *   5 trade-offs and alignment · 6 outcome · 7 prototype or motion · 8 what I'd do next
 *
 * The words are condensed from John's own full write-up (the old hiring.html),
 * with no new facts. Client firm names and participants stay out of the public
 * trailer; they are in the full case study, behind the password (api/case.js).
 * TODO(john): rewrite anything that doesn't sound like you.
 */
import todoList from '../assets/cases/fowa/todo-list.webp';
import collapsing from '../assets/cases/fowa/collapsing-stepper.webp';
import stepperV1 from '../assets/cases/fowa/stepper-v1.webp';
import legacyForm from '../assets/cases/fowa/legacy-form.webp';
import type { LineId } from './lines';

export interface CaseImage { src: string; alt: string; w: number; h: number; caption: string }

export interface CaseStudy {
  slug: string;
  line: LineId;
  name: string;
  sub: string;
  status: string;
  summary: string;
  facts: { label: string; value: string }[];
  problem: { text: string[]; image: CaseImage };
  final: CaseImage[];
  role: string;
  insights: { insight: string; decision: string }[];
  tradeoffs: { title: string; text: string }[];
  /** TODO(john) notes shown nowhere; kept here so the gaps are easy to find. */
  todo?: string[];
  outcome: { lead: string; proof: string[]; quote?: { text: string; by: string }; changes: { what: string; enabled: string }[] };
  motion: { title: string; text: string; image: CaseImage };
  next: string;
  deep: { title: string; text: string };
}

export const FOWA: CaseStudy = {
  slug: 'fowa',
  line: 'fowa',
  name: 'Future of Wealth Advisory',
  sub: 'Bank of New York · Wealth Services',
  status: 'NDA',
  summary: 'The bank was consolidating two advisor platforms into one. I helped reimagine how advisors open accounts and move assets, two workflows that touch millions of dollars a day.',
  facts: [
    { label: 'Role', value: 'Product designer' },
    { label: 'Team', value: '2 studio designers, a design lead, product partners and user research' },
    { label: 'Timeline', value: 'About 8 months' },
    { label: 'Outcome', value: 'Validated, development-ready designs for both workflows' },
  ],
  problem: {
    text: [
      'Advisors rated opening accounts their single biggest pain point, above trading, transfers and every other task. One account took 3 to 30 days and 10 or more separate tools, and the legacy form gave no sign of what was left or what was blocking it. The worst of it came after submission, when Not In Good Order rejections piled up with no clear way to fix them.',
      'Moving assets had a different problem: fear. Three entry points led into the same workflow, and the direction of a transfer stayed unclear until the very end. Advisors were moving client money, and a mistake couldn’t be undone.',
    ],
    image: { src: legacyForm, w: 1430, h: 700, alt: 'The legacy account-opening form: a five-step wizard whose second step is one long scrolling form.',
      caption: 'Before: a five-step wizard that implied simplicity. Step two was one long form with no progress signal and no end in sight.' },
  },
  final: [
    { src: todoList, w: 1440, h: 980, alt: 'New Account Opening: a To-Do List rail with every section and its status, beside the active form.',
      caption: 'New Account Opening: the To-Do List keeps every section and its status in view, and advisors can work through it in any order.' },
    { src: collapsing, w: 1368, h: 912, alt: 'Asset Movement: finished steps collapsed into summary cards, from account to method, above the review.',
      caption: 'Asset Movement: each finished step collapses into a summary card, so the whole transfer is on screen before Submit.' },
  ],
  role: 'I owned the New Account Opening design end to end and designed the collapsing stepper for Asset Movement, with a second studio designer, our design lead, product partners and the user research team. Research ran the discovery and validation studies; choosing assets before the transfer method was our design lead’s call.',
  insights: [
    { insight: 'Advisors never start with complete information. They chase clients for days for income, beneficiary and disclosure details, and the old form had no model for partial progress.',
      decision: 'Turned the form into a To-Do List they can work through in any order, with a Send to client toggle so clients fill in sensitive fields themselves.' },
    { insight: 'Users weren’t afraid of complexity. They were afraid of hidden complexity.',
      decision: 'Kept everything visible: every section in the To-Do List, and every finished transfer step as a summary card.' },
    { insight: 'In Asset Movement, the fear came down to one question: where is this money going?',
      decision: 'Locked the transfer’s direction, from account to destination, at the top of the screen from step one until submission.' },
  ],
  tradeoffs: [
    { title: 'Advisors before operations',
      text: 'Advisors move money now and then and need guidance; operations staff process transfers all day and need speed. We explored a single-page power-user view, then paused it to focus on advisors, whose flow had clearer near-term priority and would set the patterns operations would build on.' },
    { title: 'Guidance and visibility, not one or the other',
      text: 'Testing the first design, a step-by-step modal, showed the order worked but each step replaced the last, so advisors rebuilt the transfer from memory at review. The collapsing stepper kept the guidance and gave back the full picture.' },
  ],
  todo: ['Swap the version-one still for a recording of the collapsing stepper prototype (plan, Phase 3 step 7).', 'Add how product, engineering, compliance and operations were brought into agreement (plan, Phase 3 step 5).'],
  outcome: {
    lead: 'Both designs were validated with advisors and are staged for implementation as the platform consolidation continues.',
    proof: [
      'The new account flow was tested with 9 participants from 9 firms; the first Asset Movement design with 11 advisors.',
      'The To-Do List was the clearest win: the research team found it noticeably reduced cognitive load, and testers used it as a checklist and a progress tracker at once.',
    ],
    quote: { text: 'I think having a checklist off to the side, it’s really nice. It shows where I’m at in the process.', by: 'An advisor in validation testing' },
    changes: [
      { what: 'To-Do List replaced the linear stepper', enabled: 'Non-linear navigation, with the whole workflow visible' },
      { what: 'Send to client', enabled: 'Clients enter sensitive details directly, with no relay through the advisor' },
      { what: 'Collapsing stepper replaced the modal', enabled: 'The full transfer is visible as it builds, and editable without losing work' },
      { what: 'Method filtered by asset type', enabled: 'Invalid method and asset combinations are ruled out by design' },
    ],
  },
  motion: {
    title: 'From a modal to the collapsing stepper',
    text: 'The first Asset Movement design walked advisors through six steps in a modal. Each step replaced the last, so by review they were rebuilding the transfer from memory. In the collapsing stepper, each step folds into a summary card with an Edit button, and the next one opens beneath it.',
    image: { src: stepperV1, w: 1440, h: 645, alt: 'The first Asset Movement design: a modal with six numbered steps across the top.',
      caption: 'Version one: a six-step modal. Compare it with the collapsing stepper above.' },
  },
  next: 'Show who owns each task in the To-Do List, since an account involves advisors, clients and approvers. Let advisors preview documents before sending, and group account types by tax treatment, the way advisors already think about them. In Asset Movement, tell recurring and one-time dates apart at a glance, and show a confirmation number the moment a transfer is submitted.',
  deep: {
    title: 'The full case study',
    text: 'Research, explorations, validation findings and the reasoning behind each decision, in my words and with the original screens. It’s under NDA, so it’s behind a password.',
  },
};

export const CASES = { fowa: FOWA } as const;
export type CaseSlug = keyof typeof CASES;
