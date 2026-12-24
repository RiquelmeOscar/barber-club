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
/** "martes 22 de diciembre" */
export const longDay = (day: string) =>
  utcDay(day).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(',', '');
/** "mar 22" */
export const chipDay = (day: string) =>
  `${utcDay(day).toLocaleDateString('es-AR', { weekday: 'short', timeZone: 'UTC' }).replace('.', '')} ${Number(day.slice(8))}`;
/** The day of an instant in the shop: "mar 22 dic" */
export const dayOf = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short', timeZone }).replace(/[.,]/g, '');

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
