import { expect, it } from 'vitest';
import { activity, activityQuestion } from './activity';
import { activityReply } from '../sandbox/reply';

const now = new Date('2026-12-17T15:00:00Z');
it('matches the public update and Zee’s answer for every same-day entry', () => {
  const reply = activityReply(activityQuestion, now);
  for (const item of activity(now).items) {
    expect(reply?.say).toContain(item.summary);
    expect(reply?.say).toContain(item.displayDate);
  }
  expect(activityReply('What has John written lately?', now)).toBeUndefined();
});

it('excludes future and expired entries at New York midnight', () => {
  const base = { id: 'example', title: 'Title', summary: 'Example' };
  const entries = [{ ...base, date: '2026-12-18' }, { ...base, date: '2026-12-15', expires: '2026-12-17' }];
  expect(activity(new Date('2026-12-18T04:59:00Z'), entries).items).toHaveLength(0);
  expect(activity(new Date('2026-12-18T05:00:00Z'), entries).items).toHaveLength(1);
});

it('distinguishes old news from no news', () => {
  expect(activityReply('What’s new?', new Date('2030-01-01'))?.say).toContain('Last shared');
  expect(activityReply('What’s new?', new Date('2020-01-01'))?.destination).toBe('essays');
});
