/**
 * Home page copy, verbatim from the approved v5 reference
 * (design/v5/reference/portfolio-home-BC-v5.html).
 *
 * ALL OF THIS IS PLACEHOLDER: John writes his own prose. Do not polish it.
 * Open items are marked TODO(john).
 */
import type { LineId } from './lines';
import { ESSAY_URL } from './lines';
import { SITE } from './site';
import { href } from '../routes';

/** A run of text: plain, an expanding word, a link, or John's name with his photo beside it. */
export type Seg =
  | string
  | { word: string; text: string; line?: LineId }
  | { href: string; text: string }
  | { name: string };

export interface Expansion {
  /** Matches the `word` that opens it. */
  id: string;
  /** Set when the word that opens this lives inside another expansion. */
  parent?: string;
  body: Seg[];
}

export interface IntroPara {
  kind: 'stand' | 'body';
  segs: Seg[];
  /** Paragraphs that open under this one, in document order. */
  expansions: Expansion[];
}

/**
 * The intro follows the structure of emilycampbell.co (at John's request):
 * a greeting (click it for another), a first-person sentence with the name and
 * photo inline, then a second paragraph. Clicking a
 * highlighted word turns it into plain text and opens a paragraph below it.
 *
 * Two sentences at John's request (Dec 2026, artifact comment): where he works,
 * then his focus as a design engineer, builder and systems thinker. The second
 * sentence's wording is Claude's draft from his words. TODO(john): rewrite.
 */

export const INTRO: IntroPara[] = [
  {
    kind: 'stand',
    segs: [
      'I’m ',
      { name: SITE.name },
      ', a senior\u00a0',
      { word: 'designer', text: 'product designer' },
      ' at the Bank of New York, designing how advisors ',
      // Only "open accounts" is the button: a button can't wrap, and the longer
      // phrase left "advisors" alone on a line on phones.
      { word: 'fowa', text: 'open accounts', line: 'fowa' },
      ', move assets and lend\u00a0securities.',
    ],
    expansions: [
      {
        id: 'designer',
        body: [
          'I’m in the Wealth Services group, in the Clearing & Servicing pods, designing complex financial workflows for advisors managing institutional-scale assets. I was on the ground floor of ',
          { word: 'wove', text: 'Wove' },
          '.',
        ],
      },
      {
        id: 'wove',
        parent: 'designer',
        body: [
          'Wove was the bank’s ground-up rebuild of its advisor platform, and I was there from the start. Years of bridging legacy software with modern UX taught me how to design systems that scale.',
        ],
      },
      {
        id: 'fowa',
        body: [
          'On Future of Wealth Advisory I reimagined account opening and asset movement workflows for a platform consolidation, designing a To-Do List pattern and a collapsing stepper. It’s under NDA, so I walk through it on request.',
        ],
      },
    ],
  },
  {
    kind: 'body',
    segs: [
      'At heart I’m a\u00a0',
      { word: 'handoff', text: 'design engineer' },
      ', a\u00a0',
      { word: 'labs', text: 'builder', line: 'labs' },
      ' and a\u00a0',
      { word: 'systems', text: 'systems thinker' },
      '.',
    ],
    expansions: [
      {
        id: 'handoff',
        body: [
          'I ran an internal study with developers, tech leads, QE and Scrum leads on how they really use Figma Dev Mode. The short version: handoff is a communication problem, and no single tool solves it. ',
          { href: 'https://johnrubino.substack.com/p/i-ran-a-study-on-how-engineers-actually', text: 'Read the study' },
          '.',
        ],
      },
      {
        id: 'labs',
        body: [
          'I’m an advisor to Colllective Design, an AI-native product and brand studio.',
        ],
      },
      {
        id: 'systems',
        body: [
          'I bring the same enterprise-level systems thinking to early-stage teams: foundations that won’t break as they scale.',
        ],
      },
    ],
  },
];

/**
 * "Work": the three case studies (brief §8), right under the intro so
 * the work is the second thing a visitor sees. Descriptions are verbatim from
 * the live johnrubino.design work cards; sublines follow brief §8, with "Bank of
 * New York" as on the rest of this page (John confirmed, Dec 2026). All three are behind a request, as on
 * the live site. TODO(john): confirm copy and the request wording.
 */
const ask = (name: string) =>
  `mailto:johnrubinodesign@gmail.com?subject=${encodeURIComponent(`Portfolio access request: ${name}`)}`
  + `&body=${encodeURIComponent(`Hi John,\n\nI'd like to request access to your case study: ${name}.\n`)}`;

export const WORK = {
  heading: 'Work',
  cta: 'Request access',
  items: [
    {
      line: 'fowa' as LineId,
      name: 'Future of Wealth Advisory',
      sub: 'Bank of New York · Wealth Services',
      status: 'NDA',
      text: 'Reimagined account opening and asset movement for a two-platform consolidation, and delivered validated, development-ready designs for both.',
      media: 'fowa' as const,
      alt: 'Future of Wealth Advisory: the To-Do List design',
      // The public trailer (portfolio plan 1.1); the full study is behind a password there.
      href: href('fowa'),
      cta: 'Read the case study',
    },
    {
      line: 'fpl' as LineId,
      name: 'Fully Paid Lending',
      sub: 'Bank of New York · Wealth Services',
      status: 'NDA',
      text: 'Turned an underused NetX360 tool into one advisors act on. Shipped February 2026. In beta, one opportunity it surfaced was $27M lent in a day.',
      media: 'fpl' as const,
      alt: 'Fully Paid Lending: the final design',
      href: ask('Fully Paid Lending'),
    },
    {
      line: 'ppr' as LineId,
      name: 'Purple Panda Rentals',
      sub: 'Founder project · Mobile',
      status: 'In progress',
      text: 'Founded a rental marketplace for college students and designed the mobile app from research to tested prototypes, with 270 survey respondents and 17 usability testers.',
      // TODO(john): no Purple Panda screen is in the repo yet; it shows its icon until one is added.
      media: 'ppr' as const,
      alt: '',
      href: ask('Purple Panda Rentals'),
    },
  ],
};

/**
 * "Currently shipping for": what John is doing now, right under the intro.
 * Copy is verbatim from the live johnrubino.design home page.
 */
export const CURRENTLY = {
  heading: 'Currently shipping for',
  items: [
    {
      eyebrow: 'Day role · New York, NY',
      name: 'Bank of New York',
      icon: 'case' as const, line: 'fowa' as LineId,
      // One sentence, at John's request; kept verbatim from the original two. Dropped:
      // 'Senior Product Designer within the Wealth Services group — Clearing & Servicing Pods.'
      text: 'Designing complex financial workflows for advisors managing institutional-scale assets.',
      tags: ['Enterprise UX', 'Wealth Services', 'Design Systems', 'Fintech'],
    },
    {
      eyebrow: 'Advisor · Product & Brand Studio',
      name: 'Colllective Design',
      icon: 'lab' as const, line: 'labs' as LineId,
      // One sentence, at John's request; kept verbatim from the original two. Dropped:
      // 'Helping founders build intelligent, human-centered products.'
      text: 'Advisor to Colllective Design, an AI-native product and brand studio.',
      tags: ['AI-Native', 'Venture Design', 'Product Strategy', '0-to-1'],
    },
    {
      eyebrow: 'Writer · Substack',
      name: 'Design Thinker',
      icon: 'essay' as const, line: 'write' as LineId,
      text: 'Short, provocative essays on the future of design practice, AI as creative infrastructure, and building sustainable design careers in a rapidly changing industry.',
      tags: ['Design Thinking', 'AI & Future of Work', 'Career'],
    },
  ],
};

/* ---------- How I AI ---------- */

const S = 'https://johnrubino.substack.com/p/';

export const HOW_I_AI = {
  label: 'How I AI',
  title: 'How I AI',
  opener: 'I use AI in two modes: inside a locked design system at work, and to invent outside it on my own.',
  quote: '“Figma isn’t done. It just isn’t always the starting line anymore.”',
  thinkHeading: 'What I think',
  principles: [
    {
      lead: 'Process dictates tooling.',
      text: 'Shipping inside a locked design system and inventing outside it are different skills, so I pick the starting line per mode.',
      link: { text: 'Figma isn’t always the starting line', href: ESSAY_URL },
    },
    {
      lead: 'Orchestrate, then judge.',
      text: 'Outcome clarity, system awareness and direction-setting get work moving; output judgment, where taste and domain expertise live, decides if it’s good.',
      link: { text: 'From Pixel Pusher to Orchestrator', href: `${S}from-pixel-pusher-to-orchestrator` },
    },
    {
      lead: 'Design the substrate, not just the surface.',
      text: 'As interfaces get generated at runtime, the design moves into the rules and context that decide what shows.',
      link: { text: 'The Interface Is Disappearing', href: `${S}the-interface-is-disappearing-heres` },
    },
    {
      lead: 'Handoff is a communication problem.',
      text: 'No single tool fixes it. Clear freeze points, branches and edge-case specs do more than another plugin.',
      link: { text: 'The Dev Mode study', href: `${S}i-ran-a-study-on-how-engineers-actually` },
    },
  ],
  toolsToggle: 'Tools I’ve written about',
  allEssays: { text: 'All essays on Design Thinker', href: SITE.substack },
  tools: [
    { text: 'Figma MCP', href: ESSAY_URL },
    { text: 'Figma Make', href: ESSAY_URL },
    { text: 'Codex', href: ESSAY_URL },
    { text: 'Devin', href: ESSAY_URL },
    { text: 'Claude Design', href: `${S}claude-design-just-dropped-heres` },
    { text: 'Lovable', href: `${S}building-a-figma-plugin-with-lovable` },
    { text: 'Gemini Gems', href: `${S}building-an-ai-powered-ux-research` },
  ],
  // TODO(john): slot 2 (brief §9, §13 Q4). Leave exactly as written until John fills it.
  toolsSlot: '[daily stack · John to confirm]',
  doneHeading: 'What I’ve done',
  cards: [
    {
      title: 'Design with AI in production',
      summary: 'Figma plus AI inside a locked design system, constraints first.',
      proof: [
        {
          line: 'write' as const,
          href: ESSAY_URL,
          text: 'Figma designs into an AI coding environment through a Figma MCP, pulling design-system components into prototypes and back into Figma. Iteration time roughly halved once configured.',
        },
        {
          line: 'write' as const,
          href: ESSAY_URL,
          text: 'Account-opening concepts: ideated low-navigation directions in Figma Make, then refined them by hand on canvas.',
        },
        // TODO(john): slot 1 (brief §9, §13 Q3). Leave exactly as written until John fills it.
        { slot: 'An AI-first vision prototype with four designers. [Project name · link · John to confirm]' },
      ],
    },
    {
      title: 'Build my own AI tools',
      summary: 'Small tools that sit beside the design process.',
      proof: [
        {
          line: 'write' as const,
          href: `${S}building-a-figma-plugin-with-lovable`,
          text: 'Your AI Co-Pilot: a Figma plugin built with Lovable that reviews UI, content, UX and accessibility against WCAG.',
        },
        {
          line: 'write' as const,
          href: `${S}building-an-ai-powered-ux-research`,
          text: 'A UX research agent built with Google Gemini Gems, for personas and usability analysis.',
        },
      ],
    },
    {
      title: 'Advise and write in the open',
      summary: 'AI-native work with founders, and essays on where design is going.',
      proof: [
        {
          line: 'labs' as const,
          href: 'https://johnrubino.design',
          text: 'Advisor to Colllective Design, an AI-native product and brand studio.',
        },
        {
          line: 'write' as const,
          href: `${S}claude-design-just-dropped-heres`,
          text: 'A hands-on read of Claude Design, a conversational design environment.',
        },
        {
          line: 'write' as const,
          href: `${S}mcp-and-the-agentic-future`,
          text: 'MCP and the agentic future: what it means for designers building tomorrow’s tools.',
        },
      ],
    },
  ],
};

export type Proof = (typeof HOW_I_AI.cards)[number]['proof'][number];
