interface Update {
  id: string;
  date: string;
  expires?: string;
  title: string;
  summary: string;
}
export const activityQuestion: string;
export function activity(now?: Date, entries?: Update[]): {
  label: string;
  items: (Update & { displayDate: string })[];
};
