import type { Panel } from '../lib/types.ts';

type Role = Panel['role'];
/** Screens that change a part of the settings, each with its own save. */
export type SettingsSection = 'prices' | 'rewards' | 'points' | 'identity';
export type Section =
  | 'cashier' | 'customer' | 'appointments' | 'booking' | 'block' | 'hours' | 'activity' | 'local' | SettingsSection | 'team' | 'pause';

interface SectionInfo {
  label: string;
  /** After /panel/<slug>/ */
  path: string;
  /** Destination of the main bar it belongs to. */
  nav: Section;
  roles: readonly Role[];
}

/** What each role is offered. The permission itself is enforced by the database functions. */
export const SECTIONS: Record<Section, SectionInfo> = {
  cashier: { label: 'Caja', path: '', nav: 'cashier', roles: ['owner', 'barber'] },
  customer: { label: 'Cliente', path: 'cliente', nav: 'cashier', roles: ['owner', 'barber'] },
  appointments: { label: 'Turnos', path: 'turnos', nav: 'appointments', roles: ['owner', 'barber'] },
  booking: { label: 'Anotar turno', path: 'turnos/nuevo', nav: 'appointments', roles: ['owner'] },
  block: { label: 'Bloquear horario', path: 'turnos/bloquear', nav: 'appointments', roles: ['owner'] },
  activity: { label: 'Actividad', path: 'actividad', nav: 'activity', roles: ['owner', 'barber', 'support'] },
  local: { label: 'Mi local', path: 'local', nav: 'local', roles: ['owner', 'support'] },
  prices: { label: 'Servicios y precios', path: 'local/precios', nav: 'local', roles: ['owner', 'support'] },
  hours: { label: 'Horarios', path: 'local/horarios', nav: 'local', roles: ['owner', 'support'] },
  rewards: { label: 'Premios', path: 'local/premios', nav: 'local', roles: ['owner', 'support'] },
  points: { label: 'Puntos', path: 'local/puntos', nav: 'local', roles: ['owner', 'support'] },
  identity: { label: 'Datos del local', path: 'local/datos', nav: 'local', roles: ['owner', 'support'] },
  team: { label: 'Equipo', path: 'local/equipo', nav: 'local', roles: ['owner', 'support'] },
  pause: { label: 'Pausar el club', path: 'local/pausa', nav: 'local', roles: ['owner'] },
};

const allowed = (role: Role) => (Object.keys(SECTIONS) as Section[]).filter((s) => SECTIONS[s].roles.includes(role));

export const navFor = (role: Role): Section[] => allowed(role).filter((s) => SECTIONS[s].nav === s);

/**
 * Section for an address. If it is unknown or belongs to another role, the one that contains it
 * ("local/..." opens Mi local), or else the first one of the role.
 */
export function resolveSection(role: Role, path: string): Section {
  const clean = path.replace(/\/+$/, '');
  const own = allowed(role);
  const at = (address: string) => own.find((s) => SECTIONS[s].path === address);
  return at(clean) ?? at(clean.split('/')[0]!) ?? own[0]!;
}

export const sectionUrl = (slug: string, section: Section): string =>
  `/panel/${slug}${SECTIONS[section].path && `/${SECTIONS[section].path}`}`;
