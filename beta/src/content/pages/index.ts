/**
 * Copy for the About, Labs, Writing and Resume pages, extracted verbatim from
 * the live johnrubino.design pages (scripts/extract-live-pages.py and
 * scripts/extract-navori.py). Edit the JSON, or re-run the scripts after
 * changing the live pages.
 */
import aboutJson from './about.json';
import labsJson from './labs.json';
import navoriJson from './navori.json';
import resumeJson from './resume.json';
import writingJson from './writing.json';

/** A run of text; `b` marks words that were bold on the live page. */
export interface Seg { t: string; b: boolean }
export interface Link { href: string; text: string }
export interface Box { title: string; text: string }

export type AboutBlock = { p: Seg[] } | { box: Box } | { link: Link } | { tags: string[] };
export interface About {
  title: string;
  bio: Seg[];
  links: Link[];
  stats: { value: string; label: string }[];
  sections: { label: string; heading: string; blocks: AboutBlock[] }[];
  cta: { heading: string; sub: string; links: Link[] };
}

export interface LabProject { name: string; status: string; text: string; stackLabel: string; stack: string[]; story: string | null }
export interface Labs { title: string; intro: string; projects: LabProject[] }

export type StoryBlock = { p: string } | { lead: string } | { box: Box } | { quote: string } | { facts: [string, string][] };
export interface Story { sections: { id: string; icon: string; title: string; subtitle?: string; blocks: StoryBlock[] }[] }

export interface Writing { title: string; intro: string }

export interface Role { company: string; title: string; dates: string; bullets?: Seg[][]; text?: Seg[] }
export interface Resume {
  name: string;
  pdf: string;
  pdfLabel: string;
  lede: string;
  contact: Link[];
  summaryLabel: string;
  summary: Seg[];
  experienceLabel: string;
  roles: Role[];
}

export const ABOUT = aboutJson as About;
export const LABS = labsJson as Labs;
export const NAVORI = navoriJson as Story;
export const WRITING = writingJson as Writing;
export const RESUME = resumeJson as Resume;
