// The days of the agenda and of the calendar. Days are written "2026-12-24", without time zone.
import { describe, expect, it } from 'vitest';
import { agendaDays, dayMarks } from '../apps/web/src/lib/agenda.ts';
import { dayIn, daysBetween, monthWeeks, weekStart } from '../apps/web/src/lib/format.ts';
import type { AgendaBlock, AgendaItem } from '../apps/web/src/lib/types.ts';

const TZ = 'America/Argentina/Buenos_Aires';
const appointment = (id: string, starts_at: string, staff_id = 'ana') => ({ id, starts_at, staff_id }) as AgendaItem;
const block = (id: string, starts_at: string, ends_at: string, staff_id: string | null = null): AgendaBlock => ({ id, starts_at, ends_at, staff_id });
const days = (appointments: AgendaItem[], blocks: AgendaBlock[] = [], from = '2026-12-24') =>
  agendaDays({ appointments, blocks }, { from, today: '2026-12-24', timeZone: TZ })
    .map((d) => [d.from, d.to, d.blocked, [...d.blocks, ...d.appointments].map((x) => x.id).join()]);

describe('days', () => {
  it('an instant belongs to the day of the shop, not to the one in UTC', () => {
    expect(dayIn('2026-12-27T02:30:00Z', TZ)).toBe('2026-12-26');
    expect(dayIn('2026-12-27T03:00:00Z', TZ)).toBe('2026-12-27');
  });
  it('weeks start on Monday, also from a Sunday and across the year', () => {
    expect(weekStart('2026-12-27')).toBe('2026-12-21');
    expect(weekStart('2026-12-28')).toBe('2026-12-28');
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
  });
  it('counts days between two dates', () => {
    expect(daysBetween('2026-12-24', '2027-01-01')).toBe(8);
    expect(daysBetween('2026-12-24', '2026-12-20')).toBe(-4);
  });
  it('a month is made of whole weeks', () => {
    expect(monthWeeks('2027-02')).toEqual(['2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22']);
    expect(monthWeeks('2026-12')).toEqual(['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
  });
});

describe('the list of the agenda', () => {
  it('always starts with today, and joins the empty days', () => {
    expect(days([appointment('a', '2026-12-28T13:30:00Z')])).toEqual([
      ['2026-12-24', '2026-12-24', false, ''],
      ['2026-12-25', '2026-12-27', false, ''],
      ['2026-12-28', '2026-12-28', false, 'a'],
      ['2026-12-29', null, false, ''],
    ]);
  });
  it('from a past day, today is still on its own', () => {
    expect(days([], [], '2026-12-20')).toEqual([
      ['2026-12-20', '2026-12-23', false, ''],
      ['2026-12-24', '2026-12-24', false, ''],
      ['2026-12-25', null, false, ''],
    ]);
  });
  it('a block of several days shows once, and the days it covers say so', () => {
    expect(days([appointment('a', '2026-12-27T15:00:00Z')], [block('b', '2026-12-25T03:00:00Z', '2026-12-29T03:00:00Z')])).toEqual([
      ['2026-12-24', '2026-12-24', false, ''],
      ['2026-12-25', '2026-12-25', true, 'b'],
      ['2026-12-26', '2026-12-26', true, ''],
      ['2026-12-27', '2026-12-27', true, 'a'],
      ['2026-12-28', '2026-12-28', true, ''],
      ['2026-12-29', null, false, ''],
    ]);
  });
  it('a block that began before the list goes in its first day', () => {
    expect(days([], [block('b', '2026-12-20T03:00:00Z', '2026-12-26T03:00:00Z')])).toEqual([
      ['2026-12-24', '2026-12-24', true, 'b'],
      ['2026-12-25', '2026-12-25', true, ''],
      ['2026-12-26', null, false, ''],
    ]);
  });
  it('part of a day blocked does not make a blocked day', () => {
    expect(days([], [block('b', '2026-12-24T16:00:00Z', '2026-12-24T17:00:00Z')])[0]).toEqual(['2026-12-24', '2026-12-24', false, 'b']);
  });
});

it('the calendar says how many appointments each day has', () => {
  const marks = dayMarks([appointment('a', '2026-12-26T14:00:00Z'), appointment('b', '2026-12-27T02:30:00Z'), appointment('c', '2026-12-28T14:00:00Z')], TZ);
  expect([...marks]).toEqual([['2026-12-26', '2 turnos'], ['2026-12-28', '1 turno']]);
});
