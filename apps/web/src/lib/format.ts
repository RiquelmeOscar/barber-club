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

export const EVENT_LABEL: Record<EventType, string> = {
  visit: 'Corte',
  referral: 'Trajo a un amigo',
  welcome: 'Bienvenida',
  redeem: 'Canje',
  adjust: 'Ajuste',
  void: 'Anulación',
};

export const ROLE_LABEL = { owner: 'Dueño', barber: 'Barbero', support: 'Soporte' } as const;
