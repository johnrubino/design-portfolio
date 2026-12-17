// Public copy only. Newest first within a day. Never put drafts or private notes here.
const updates = [
  {
    id: 'zee', date: '2026-12-17', title: 'Meet Zee',
    summary: 'John gave his glass AI guide a home planet, a dry sense of humor and strong opinions about design.',
  },
  {
    id: 'navori', date: '2026-12-17', title: 'A new way through Navori',
    summary: 'John redesigned the Navori walkthrough with keycap-style controls that show which steps you’ve finished.',
  },
];

export const activityQuestion = 'What’s John been up to?';

export function activity(now = new Date(), entries = updates) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York' }).format(now);
  const items = entries.filter(item => item.date <= today && (!item.expires || item.expires > today))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const stale = !items.length || Date.parse(today) - Date.parse(items[0].date) > 30 * 86400000;
  return {
    label: stale ? 'Last shared' : 'Latest updates',
    items: items.map(item => ({
      ...item,
      displayDate: new Date(item.date).toLocaleDateString('en-US', {
        timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric',
      }),
    })),
  };
}
