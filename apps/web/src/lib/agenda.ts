import { addDays, dayIn, plural } from './format.ts';
import type { Agenda, AgendaBlock, AgendaItem } from './types.ts';

/** One heading of the agenda: a day with something, or several empty days in a row. */
export interface AgendaDay {
  from: string;
  /** Null: from there on there is nothing else. */
  to: string | null;
  /** The whole day is blocked. */
  blocked: boolean;
  appointments: AgendaItem[];
  blocks: AgendaBlock[];
}

const justBefore = (iso: string) => new Date(Date.parse(iso) - 1).toISOString();

/** First and last day a block touches, and the first and last one it covers whole. */
export function blockDays(b: AgendaBlock, timeZone: string) {
  const first = dayIn(b.starts_at, timeZone);
  const last = dayIn(justBefore(b.ends_at), timeZone);
  const fromMidnight = dayIn(justBefore(b.starts_at), timeZone) < first;
  const toMidnight = dayIn(b.ends_at, timeZone) > last;
  return { first, last, wholeFrom: fromMidnight ? first : addDays(first, 1), wholeTo: toMidnight ? last : addDays(last, -1) };
}

/**
 * The agenda as a list, from a day on. Today always has its heading; empty days are joined.
 * A block of several days is shown once, where it starts, and the days it covers are marked.
 */
export function agendaDays(
  { appointments, blocks }: Pick<Agenda, 'appointments' | 'blocks'>,
  { from, today, timeZone, person }: { from: string; today: string; timeZone: string; /** The list is of one person. */ person?: boolean },
): AgendaDay[] {
  const ofDay = new Map<string, AgendaItem[]>();
  let last = today;
  const until = (day: string) => {
    if (day > last) last = day;
  };
  for (const a of appointments) {
    const day = dayIn(a.starts_at, timeZone);
    if (day < from) continue;
    ofDay.set(day, [...(ofDay.get(day) ?? []), a]);
    until(day);
  }
  const spans = blocks.map((b) => ({ b, ...blockDays(b, timeZone) })).filter((s) => s.last >= from);
  for (const s of spans) until(s.last);

  const days: AgendaDay[] = [];
  for (let day = from; day <= last; day = addDays(day, 1)) {
    const entry: AgendaDay = {
      from: day,
      to: day,
      blocked: spans.some((s) => (s.b.staff_id === null || person) && s.wholeFrom <= day && day <= s.wholeTo),
      appointments: ofDay.get(day) ?? [],
      blocks: spans.filter((s) => (s.first > from ? s.first : from) === day).map((s) => s.b),
    };
    const before = days.at(-1);
    const empty = (d: AgendaDay) => d.from !== today && !d.appointments.length && !d.blocks.length;
    if (before && empty(before) && empty(entry) && before.blocked === entry.blocked) before.to = day;
    else days.push(entry);
  }
  days.push({ from: addDays(last, 1), to: null, blocked: false, appointments: [], blocks: [] });
  return days;
}

/** What the calendar says about each day that has appointments. */
export function dayMarks(appointments: AgendaItem[], timeZone: string): Map<string, string> {
  const count = new Map<string, number>();
  for (const a of appointments) {
    const day = dayIn(a.starts_at, timeZone);
    count.set(day, (count.get(day) ?? 0) + 1);
  }
  return new Map([...count].map(([day, n]) => [day, plural(n, 'turno', 'turnos')]));
}
