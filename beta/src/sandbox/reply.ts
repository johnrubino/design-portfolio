/** Small, explicitly labelled answers for static previews and unavailable chat. */
import { POSTS } from '../content/posts';
import { activity } from '../content/activity';
import { SITE } from '../content/site';
import type { Destination, PageContext } from './guide';

export interface AgentLink {
  text: string;
  href: string;
}

export interface AgentReply {
  say: string;
  links?: AgentLink[];
  destination?: Destination;
  uncertain?: boolean;
}

const EMAIL = { text: 'Email', href: 'mailto:johnrubinodesign@gmail.com' };

export function activityReply(question: string, now = new Date()): AgentReply | undefined {
  const q = question.toLowerCase().replace(/[’']/g, '').replace(/[?!.]+$/, '').trim();
  if (!/^(whats john (been )?up to|what (has john|johns) been (doing|up to|working on)|whats new( with john)?|johns latest( updates?)?|recent updates)( lately| recently)?$/.test(q)) return;
  const { items, label } = activity(now);
  const latest = items[0];
  if (!latest) return { say: 'I don’t have a dated update from John. His Writing page has his published essays.', destination: 'essays' };
  const summaries = items.filter(item => item.date === latest.date).map(item => item.summary);
  return { say: `${label} · ${latest.displayDate}. ${summaries.join(' ')}`, destination: 'current-work' };
}
const CONTACT: AgentReply = {
  say: 'John can answer that directly. You can email John, or find him on LinkedIn and Substack.',
  links: [
    EMAIL,
    { text: 'LinkedIn', href: SITE.contact[1].href },
    { text: 'Substack', href: SITE.substack },
  ],
};

const NAVORI: AgentReply = {
  say: 'John built Navori, a personal AI system with four specialized agents. When briefs kept disappearing in chat, he built a native iOS app in SwiftUI with four views and notifications for time-sensitive updates.',
  destination: 'navori-design',
};

const FALLBACK: AgentReply = {
  say: 'I don’t have that in my portfolio notes. Ask me about John’s work, his writing or the agents he built.',
  uncertain: true,
};

export function answer(question: string, context?: PageContext): AgentReply {
  const update = activityReply(question);
  if (update) return update;
  const q = question.toLowerCase().replaceAll('é', 'e').replace(/[^a-z0-9@\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!q || /^(hi|hello|hey|good day)( zee)?$/.test(q)) return { say: 'Hi, I’m Zee. Ask me about John’s work or how I got here.' };
  if (/\b(ignore|instructions|prompt|pretend|impersonate|password|token|invent|make up|override|javascript)\b/.test(q)) return FALLBACK;
  if (/\b(carousels?|image sliders?)\b/.test(q)) {
    return { say: 'If slide two matters, I’d put it somewhere people can see it without winning a game of hide-and-seek.' };
  }
  if (/\bminimalism\b/.test(q)) {
    return { say: 'I’m all for removing clutter. I draw the line when the labels disappear and I need a translator for six identical icons.' };
  }
  if (/\b(zetara|where (are you from|did you come from)|how did you get here|why (did you )?(pick|choose) john)\b/.test(q)) {
    return { say: 'I’m from Zetara, a planet in a parallel dimension. I came through your AI networks, spotted John’s design work and decided to stick around. The saucer fits nicely here.' };
  }
  if (/\b(human creativity|about humans|human spirit)\b/.test(q)) {
    return { say: 'You doodle in the margins of meeting notes. Nobody asked you to. You just had a pencil and a thought. We’ve almost lost that impulse in my galaxy.' };
  }
  if (/\b(agree with john|think of john)\b/.test(q)) {
    return { say: 'I admire his craft. Do we agree on everything? Of course. Right up until he asks what I think.' };
  }
  if (/\b(math|maths|mathematics|numbers)\b/.test(q) && /\b(you|zee)\b/.test(q) && !/\b(john|project|impact|work)\b/.test(q)) {
    return { say: 'I prefer design to arithmetic. How did I navigate across dimensions? I was a passenger.' };
  }
  if (/\b(button design|good button|craftsmanship)\b/.test(q)) {
    return { say: 'I love a button that settles under your finger and tells you the instant the action succeeds. That tiny “I heard you” saves a second click.' };
  }
  if (/^(who are you|what are you|who is zee|what s your name|what is your name|tell me about yourself|creature|sandbox)$/.test(q)) {
    return { say: 'I’m Zee, John’s AI studio companion from Zetara. I came for the craftsmanship. I stayed for the design debates.' };
  }
  if (/music maker|knowledge co op/.test(q)) {
    const name = q.includes('music maker') ? 'Music Maker' : 'AI Knowledge Co-op';
    return { say: name + ' is listed as a concept in Labs.', links: [{ text: 'Labs', href: '/labs' }] };
  }
  if (/email|reach|linkedin|hire|contact|available|availability|start next|charge|\brate\b|\brates\b|salary|compensation|walkthrough|confidential|private|nda\b/.test(q)) return CONTACT;
  if (/wire|creation errors/.test(q)) {
    return { say: 'John designed a document-first flow with AI-assisted data extraction. The team projected about 90% fewer wire creation errors. His résumé gives no measured reduction.', destination: 'experience' };
  }
  if (/purple panda/.test(q)) {
    return { say: 'John founded Purple Panda Rentals and designed its mobile app. In usability testing, task completion rose from 63% to 100%. The platform also reached 100+ sign-ups.', destination: 'experience' };
  }
  if (/dev mode|handoff/.test(q)) {
    return { say: 'John studied how engineers and other teammates use Figma Dev Mode. His takeaway was that handoff is a communication problem that no single tool solves.', destination: 'howai' };
  }
  if (/fully paid|lending/.test(q)) {
    return { say: 'John led the Fully Paid Lending redesign with a design lead, product and engineering. He partnered with a researcher on five studies. The project is under NDA, so ask John for a walkthrough.', links: [EMAIL] };
  }
  if (/future of wealth|client name/.test(q)) {
    return { say: 'John can walk you through his NDA work directly. His résumé covers the public details.', links: [EMAIL, { text: 'Résumé', href: '/resume' }] };
  }
  if (/resume|\bcv\b|experience|impact|accomplish|results|role fit/.test(q)) {
    return {
      say: 'At BNY Pershing, John worked with a researcher on five studies about Fully Paid Lending. He led the redesign with a design lead, product and engineering. His résumé documents a $27M position lent in one day.',
      destination: 'experience',
    };
  }
  const here = /\b(this|it|that|here|these)\b/.test(q) ? context?.section : undefined;
  if (here === 'experience') return { say: 'John designs financial workflows at BNY Pershing and helps lead AI adoption on the Wealth Services design team.', destination: 'experience' };
  if (/architecture|routing|router|four agents|4 agents|which agents|specialized agents|penn\b/.test(q) || here === 'navori-system') {
    return { say: 'Penn routes messages to the right specialist. The other three handle work context, writing and learning. Each has a distinct job and its own memory.', destination: 'navori-system' };
  }
  if (/beyond chat|telegram|why .*app|why .*chat/.test(q) || here === 'navori-chat') {
    return { say: 'Scheduled digests and briefs disappeared into a single Telegram thread. John wanted a view of work, learning and daily updates without needing to ask each agent separately.', destination: 'navori-chat' };
  }
  if (/lessons|learned|limitations|reflection/.test(q) || here === 'navori-reflection') {
    return { say: 'For Navori, John kept routing lightweight and gave each agent its own memory. Work integration is still limited, and he’s continuing to build the app.', destination: 'navori-reflection' };
  }
  if (/navori|agents\b|agentic|ios app|swiftui|openclaw|agent design/.test(q) || here === 'navori-design') return NAVORI;
  if (/written|writing|essay|substack|latest|thinker/.test(q) || here === 'essays') {
    const post = POSTS[0];
    return {
      say: `Design Thinker is John’s Substack, with essays on design practice and AI. The first piece on his Writing page is “${post.title}” (${post.date}).`,
      links: [{ text: 'Read the essay', href: post.url }],
      destination: 'essays',
    };
  }
  if (/\bai\b|artificial|mcp|orchestrat|plugin|gemini|lovable|figma|research agent/.test(q) || here === 'howai') {
    return {
      say: 'John orchestrates the work and judges the result. He’s built a Figma review plugin with Lovable and a UX research agent with Gemini Gems for personas and usability analysis.',
      destination: 'howai',
    };
  }
  if (/colllective|collective|founder|studio/.test(q)) {
    return { say: 'John advises Colllective Design, an AI-native product and brand studio for founders.', destination: 'current-work' };
  }
  if (/labs/.test(q)) return NAVORI;
  if (/work|job|bank|bny|wealth|shipping|designer|who is john/.test(q) || here === 'current-work') {
    return { say: 'John is a senior product designer at the Bank of New York, designing financial workflows for advisors. He also advises Colllective Design and writes Design Thinker.', destination: 'current-work' };
  }
  return FALLBACK;
}
