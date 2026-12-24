import { datePage } from '../lib/format.ts';

/** A page of a calendar. The date is also written next to it, so it stays out of the reading. */
export function DateBox({ iso, timeZone }: { iso: string; timeZone: string }) {
  const { day, month } = datePage(iso, timeZone);
  return <span className="date" aria-hidden="true"><b className="num">{day}</b>{month}</span>;
}
