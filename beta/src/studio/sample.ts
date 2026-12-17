// Fictional, relative to the preview date. No visitor or model data.
export type Outcome = 'Answered' | 'Unanswered' | 'Saved reply' | 'Interrupted';
export interface Thread {
  id: number;
  age: number;
  topic: string;
  outcome: Outcome;
  turns: string[];
  flagged?: boolean;
  reviewed?: boolean;
}

function thread(id: number, age: number, topic: string, outcome: Outcome, ...turns: string[]): Thread {
  return { id, age, topic, outcome, turns };
}

export const conversations = [
  thread(1, 0, 'Portfolio', 'Answered', 'Which project should a fintech team start with?', 'I’d start with Fully Paid Lending. John worked with research, product and engineering on that redesign.', 'Can I see the full walkthrough?', 'John handles private walkthroughs. You can email him to request one.'),
  thread(2, 0, 'Hiring', 'Unanswered', 'Does John run design workshops for teams?', 'I don’t have a published answer for that. John can tell you directly.'),
  thread(3, 0, 'About Zee', 'Answered', 'How did you get here from Zetara?', 'I took the scenic route through your AI networks. Then I spotted John giving a piece of glass a personality. Naturally, I had questions.'),
  thread(4, 1, 'AI & tools', 'Answered', 'Why did John build Navori?', 'Briefs kept getting lost in a chat thread. John built a native iOS app to give those updates a place of their own.'),
  thread(5, 1, 'Writing', 'Saved reply', 'Where can I read his essays?', 'Design Thinker is John’s Substack. The Writing page lists his essays.'),
  thread(6, 2, 'Portfolio', 'Unanswered', 'Is there a public design system case study?', 'I can’t find a dedicated case study in the portfolio.'),
  thread(7, 3, 'AI & tools', 'Answered', 'What does Penn do?', 'Penn routes a message to the right specialist in Navori.'),
  thread(8, 3, 'About Zee', 'Answered', 'How do you feel about math?', 'I crossed dimensions to get away from it.'),
  thread(9, 3, 'Hiring', 'Answered', 'Can I contact John directly?', 'Yes. You can use the email link on his About page.'),
  thread(10, 3, 'Portfolio', 'Interrupted', 'How did the lending project change?', 'The team began by'),
  thread(11, 5, 'AI & tools', 'Answered', 'What has John made in SwiftUI?', 'The Navori iOS app. You can see the interface decisions in Labs.'),
  thread(12, 6, 'Portfolio', 'Answered', 'What does John do at BNY?', 'He designs financial workflows for wealth advisors.'),
  thread(13, 6, 'Writing', 'Unanswered', 'Will John write about the glass shader?', 'I don’t know what he plans to publish next.'),
  thread(14, 9, 'Portfolio', 'Answered', 'Where can I see the résumé?', 'Choose Resume in the site navigation.'),
  thread(15, 17, 'AI & tools', 'Saved reply', 'What is the Mind board?', 'A collection of tools and references that shape John’s design work.'),
  thread(16, 24, 'Hiring', 'Unanswered', 'Will John speak at our conference?', 'Only John can confirm that.'),
];

export const contacts = [
  { name: 'Maya Chen', email: 'maya@example.com', age: 0, title: 'Portfolio walkthrough', body: 'We’re building tools for advisors. Could we set up a walkthrough of the lending project?', read: false },
  { name: 'Eli Gomez', email: 'eli@example.com', age: 2, title: 'Design podcast invitation', body: 'Would John be interested in a conversation about designing with agents?', read: false },
  { name: 'Sam Reed', email: 'sam@example.com', age: 12, title: 'Studio collaboration', body: 'I’d love to compare notes on lightweight 3D interactions for the web.', read: true },
];
