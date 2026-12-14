/**
 * Sandbox answers from the public site copy. This is not a model and it does
 * not invent work that is not already on the site.
 */
import { ESSAY_URL } from '../content/lines';
import { SITE } from '../content/site';

export interface AgentLink {
  text: string;
  href: string;
}

export interface AgentReply {
  say: string;
  links?: AgentLink[];
}

const WRITE: AgentReply = {
  say: 'Design Thinker is John’s Substack, short essays on design practice and AI. The latest is “Figma isn’t always the starting line.”',
  links: [{ text: 'Read the essay', href: ESSAY_URL }],
};

const HOW: AgentReply = {
  say: 'He picks the tool from the process. He orchestrates the work, then judges whether it is good. He also builds small tools beside the design process, including a Figma review plugin and a research agent.',
  links: [{ text: 'Read how he writes about it', href: ESSAY_URL }],
};

const WORK: AgentReply = {
  say: 'John is a senior product designer at the Bank of New York, in Wealth Services, designing workflows for advisors. He also advises Colllective Design and writes Design Thinker.',
};

const LABS: AgentReply = {
  say: 'He advises Colllective Design, an AI-native studio for founders, from venture design through a first product.',
  links: [{ text: 'Labs', href: '/labs' }],
};

const CONTACT: AgentReply = {
  say: 'You can email John, or find him on LinkedIn and Substack.',
  links: [
    { text: 'Email', href: 'mailto:johnrubinodesign@gmail.com' },
    { text: 'LinkedIn', href: SITE.contact[1].href },
    { text: 'Substack', href: SITE.substack },
  ],
};

const YOU: AgentReply = {
  say: 'I’m a sandbox creature on this site. I answer from the public pages, so you can try talking to something here.',
};

const HELLO: AgentReply = {
  say: 'Hello. Ask what John is working on, what he has written, or how he uses AI.',
};

const RESUME: AgentReply = {
  say: 'His resume is a page on this site, with the roles and the work history.',
  links: [{ text: 'Resume', href: '/resume' }],
};

const FALLBACK: AgentReply = {
  say: 'I don’t have that in the public pages. I can talk about his work, his writing, Colllective Design, or how he uses AI.',
};

/** Whole-word match for short tokens, substring match for longer ones. */
function has(q: string, phrases: string[]): boolean {
  const words = q.split(' ');
  return phrases.some((p) => (p.includes(' ') || p.length > 3 ? q.includes(p) : words.includes(p)));
}

/** A reply for one question. Empty input gets a prompt, not a guess. */
export function answer(question: string): AgentReply {
  const q = question.toLowerCase().replace(/[^a-z0-9@.\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!q) return HELLO;
  if (has(q, ['who are you', 'what are you', 'your name', 'creature', 'sandbox'])) return YOU;
  if (has(q, ['hello', 'hi', 'hey', 'good day'])) return HELLO;
  if (has(q, ['email', 'reach', 'linkedin', 'hire', 'contact', 'call'])) return CONTACT;
  if (has(q, ['resume', 'cv'])) return RESUME;
  if (has(q, ['ai', 'artificial', 'mcp', 'orchestrat', 'plugin', 'gemini', 'lovable'])) return HOW;
  if (has(q, ['writ', 'essay', 'substack', 'figma', 'thinker'])) return WRITE;
  if (has(q, ['colllective', 'collective', 'advisor', 'founder', 'studio', 'labs'])) return LABS;
  if (has(q, ['work', 'job', 'bank', 'bny', 'wealth', 'shipping', 'designer', 'who is', 'about'])) return WORK;
  return FALLBACK;
}
