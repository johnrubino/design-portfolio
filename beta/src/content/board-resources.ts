/**
 * Mind board resources, from "UX Design Weekly: portfolio mood board picks"
 * (curated Dec 14, 2026), in the file's own order (ranked best-first).
 *
 * `about` is the first factual sentence of the curator's note for each, not
 * John's words. John's own note on each card stays a placeholder until he writes it.
 * Every link was live on Dec 14, 2026.
 */

export interface Resource {
  title: string;
  href: string;
  /** Where it came from: the newsletter issue and date. */
  source: string;
  about?: string;
}

const uxw = (issue: number | string, date: string) => `UX Design Weekly ${typeof issue === 'number' ? `#${issue}` : issue} · ${date}`;

export const RESOURCE_TOOLS: Resource[] = [
  { title: 'Design Engineer Craft', href: 'https://craft.gustavofior.com/', source: uxw(606, 'Sep 21, 2026'), about: 'A concise index of craft rules: typography, letter spacing, tabular numbers, OKLCH color, shadows over borders, optical alignment, a "novelty budget."' },
  { title: 'Details That Make Interfaces Feel Better', href: 'https://jakub.kr/writing/details-that-make-interfaces-feel-better', source: uxw(580, 'Mar 23, 2026'), about: 'Small, concrete interface details (text wrapping, tabular numbers, and similar) with the reasoning for each.' },
  { title: 'Refero Styles', href: 'https://styles.refero.design/', source: uxw(587, 'May 11, 2026'), about: '2,000+ real sites reduced to colors, type, spacing and a DESIGN.md.' },
  { title: 'Impeccable', href: 'https://impeccable.style/', source: uxw(590, 'Jun 1, 2026'), about: 'An agent skill that gives Codex, Claude Code and others a design vocabulary and a quality bar.' },
  { title: 'ui-feed', href: 'https://ui-feed.dev/', source: uxw(616, 'Nov 30, 2026') },
  { title: 'Just a Design List', href: 'https://justadesignlist.com/', source: uxw(589, 'May 25, 2026'), about: 'A slowly curated index of 1,500+ studios and independent designers, unranked.' },
  { title: 'Kombai Gallery', href: 'https://kombai.com/gallery/web/', source: uxw(605, 'Sep 14, 2026'), about: '20,000+ UI designs (15,000+ of them full web designs, plus dashboards and cards), free.' },
];

export const RESOURCE_INSPIRATION: Resource[] = [
  { title: 'Portfolio tips', href: 'https://www.edkf.fyi/portfolio-tips', source: `Edgard Kozlowski · ${uxw(582, 'Apr 6, 2026')}`, about: 'Short, direct advice: treat the portfolio like a movie trailer, show the work fast, pick a few strong projects aligned to your goals, treat it as a design project.' },
  { title: 'Designing Google for the AI Era', href: 'https://design.google/library/google-ai-era-visual-identity', source: uxw(617, 'Dec 7, 2026'), about: 'A well-built case-study page on how a brand’s visual language changes when software becomes an active collaborator.' },
  { title: 'Anatomy of AI Input', href: 'https://ibelick.com/anatomy-ai-input', source: `ibelick · ${uxw(605, 'Sep 14, 2026')}`, about: 'Breaks an AI prompt input down layer by layer.' },
  { title: 'The AI Interface Museum', href: 'https://interfaces.kylejeong.com/', source: uxw(603, 'Aug 31, 2026'), about: 'A visual history of how people talked to, created with and delegated to AI.' },
  { title: 'Craft is Untouchable', href: 'https://www.chrbutler.com/craft-is-untouchable', source: `Christopher Butler · ${uxw(583, 'Apr 13, 2026')}`, about: 'Argues AI doesn’t threaten craft, skipping iteration does.' },
  { title: 'AI Interaction Atlas', href: 'https://ai-interaction.com/', source: uxw(583, 'Apr 13, 2026'), about: 'Open-source shared vocabulary for human-AI interactions.' },
  { title: 'UI style guides', href: 'https://aresluna.org/ui-style-guides/', source: `Marcin Wichary · ${uxw(617, 'Dec 7, 2026')}`, about: '86 preserved interface guideline documents from the 1980s on.' },
  { title: 'Aesthetics of AI', href: 'https://www.acolorbright.com/observations/aesthetics-of-ai', source: `A Color Bright · ${uxw(584, 'Apr 20, 2026')}`, about: 'Observations on the visual identities of AI brands.' },
  { title: 'Elements (Tool UI)', href: 'https://www.assistant-ui.com/elements', source: `assistant-ui · ${uxw(570, 'Jan 12, 2026')}`, about: '151 live interface pieces for AI products: reasoning, tool calls, approvals, artifacts.' },
];

export const RESOURCE_PORTFOLIOS: Resource[] = [
  { title: 'Zui Chen', href: 'https://www.zui.ooo/', source: uxw(583, 'Apr 13, 2026'), about: 'NYC product designer who builds what he designs: AI trading agent, agent-run funds, "chat carries intent, widgets carry state."' },
  { title: 'Jessica Hsu', href: 'https://jessicahsu.design/', source: uxw(584, 'Apr 20, 2026'), about: 'Positions around "information-rich products that support high-stakes decisions," with enterprise banking and financial visibility work and measured results.' },
  { title: 'Tom Johnson', href: 'https://www.tomjohn.design/', source: uxw('#615', 'Nov 2026'), about: 'Staff designer on v0 at Vercel with writing on AI-native products and many small interactive experiments.' },
  { title: 'Serg Zorin', href: 'https://sergzorin.com/', source: uxw(604, 'Sep 7, 2026'), about: 'Staff designer at Meta: billing and payments platform, AI inference infrastructure.' },
  { title: 'Alice Zhao', href: 'https://alicezhao.work/', source: uxw(601, 'Aug 17, 2026'), about: 'AWS agentic UX, design systems at Morgan Stanley and E*Trade.' },
  { title: 'Sean Curran', href: 'https://srcurran.com/', source: uxw(605, 'Sep 14, 2026'), about: 'Design-engineer, founding designer at Foyer (fintech), with each project tagged by design and development skills.' },
  { title: 'Konrad Marzec (Mr March)', href: 'https://mr-march.com/', source: uxw(559, 'Oct 13, 2025'), about: 'Staff designer with OKX Assistant (AI in trading) and govtech case studies.' },
  { title: 'Samuel Lo', href: 'https://www.samuello.me/', source: uxw(585, 'Apr 27, 2026'), about: 'Leads design at Poly and builds the site as a desktop with model-behavior experiments.' },
  { title: 'Leah Kim', href: 'https://www.leahkim.design/', source: uxw(587, 'May 11, 2026'), about: '"Product designer who ships AI-first," built with Claude Code, concise outcomes (11 tables into 1, 83% lift).' },
  { title: 'Ben Roach', href: 'https://www.benroachdesign.com/', source: uxw(579, 'Mar 16, 2026'), about: 'Senior staff design leader at Google; one-sentence positioning, then work.' },
];
