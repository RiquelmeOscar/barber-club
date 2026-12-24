import type { EventType } from './types.ts';

const ars = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });
export const money = (pesos: number) => ars.format(pesos);
export const signed = (points: number) => (points > 0 ? `+${points}` : `−${Math.abs(points)}`);
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const shortDate = (iso: string, timeZone?: string) =>
  new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', timeZone });
export const dateTime = (iso: string, timeZone?: string) =>
  new Date(iso).toLocaleString('es-AR', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone,
  });

export const clock = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone });

/** Days written as "2026-12-22" have no time zone: read and written in UTC, they never move. */
const utcDay = (day: string) => new Date(`${day}T00:00:00Z`);
export const addDays = (day: string, n: number) => {
  const date = utcDay(day);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
};
/** The day of an instant in the shop: "2026-12-22". The Swedish way of writing dates is that one. */
const dayFormats = new Map<string, Intl.DateTimeFormat>();
export const dayIn = (iso: string, timeZone: string) => {
  let format = dayFormats.get(timeZone);
  if (!format) dayFormats.set(timeZone, (format = new Intl.DateTimeFormat('sv-SE', { timeZone })));
  return format.format(new Date(iso));
};
export const daysBetween = (from: string, to: string) => Math.round((utcDay(to).getTime() - utcDay(from).getTime()) / 86_400_000);
/** The Monday of its week. */
export const weekStart = (day: string) => addDays(day, -((utcDay(day).getUTCDay() + 6) % 7));
/** The Mondays of the weeks of a month written "2026-12". */
export const monthWeeks = (month: string) => {
  const weeks: string[] = [];
  for (let monday = weekStart(`${month}-01`); monday.slice(0, 7) <= month; monday = addDays(monday, 7)) weeks.push(monday);
  return weeks;
};
export const addMonths = (month: string, n: number) => {
  const date = utcDay(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + n);
  return date.toISOString().slice(0, 7);
};
/** "diciembre", and the year if asked: "diciembre de 2026" */
export const monthName = (month: string, year?: boolean) =>
  utcDay(`${month}-01`).toLocaleDateString('es-AR', { month: 'long', ...(year && { year: 'numeric' }), timeZone: 'UTC' });
/** "sáb" */
export const weekday = (day: string) => utcDay(day).toLocaleDateString('es-AR', { weekday: 'short', timeZone: 'UTC' }).replace('.', '');
/** "martes 22 de diciembre" */
export const longDay = (day: string) =>
  utcDay(day).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(',', '');
/** "mar 22" */
export const chipDay = (day: string) => `${weekday(day)} ${Number(day.slice(8))}`;
/** "mar 22 dic" */
export const shortDay = (day: string) => dayOf(`${day}T00:00:00Z`, 'UTC');
/** The day of an instant in the shop: "mar 22 dic" */
export const dayOf = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short', timeZone }).replace(/[.,]/g, '');

/** What the calendar says about the days with free times. */
export const freeMarks = (days: { date: string; times: string[] }[]) =>
  new Map(days.map((d) => [d.date, plural(d.times.length, 'horario libre', 'horarios libres')]));

/** The page of a calendar for an instant in the shop: "22" and "dic" */
export const datePage = (iso: string, timeZone: string) => {
  const part = (options: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString('es-AR', { ...options, timeZone }).replace('.', '');
  return { day: part({ day: 'numeric' }), month: part({ month: 'short' }) };
};

export const EVENT_LABEL: Record<EventType, string> = {
  visit: 'Corte',
  referral: 'Trajo a un amigo',
  welcome: 'Bienvenida',
  redeem: 'Canje',
  adjust: 'Ajuste',
  void: 'Anulación',
};

export const ROLE_LABEL = { owner: 'Dueño', barber: 'Barbero', support: 'Soporte' } as const;
