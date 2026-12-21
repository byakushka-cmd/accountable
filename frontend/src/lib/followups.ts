import type { FollowUp } from "./types";

function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function groupFollowUps(items: FollowUp[], today: string) {
  const week = addDays(today, 7);
  const open = items.filter((item) => !item.done && item.follow_up_date);
  const overdue = open.filter((item) => (item.follow_up_date ?? "") < today);
  const coming = open.filter((item) => {
    const due = item.follow_up_date ?? "";
    return due >= today && due <= week;
  });
  const todayItems = coming.filter((item) => item.follow_up_date === today);
  const nextWeek = coming.filter((item) => item.follow_up_date !== today);
  return { overdue, today: todayItems, nextWeek, coming };
}
