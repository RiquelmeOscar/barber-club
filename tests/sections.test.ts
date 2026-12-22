import { describe, expect, it } from 'vitest';
import { navFor, resolveSection, SECTIONS, sectionUrl, type Section } from '../apps/web/src/panel/sections.ts';

describe('panel sections', () => {
  it('shows each role only its destinations, the most used first', () => {
    expect(navFor('owner')).toEqual(['cashier', 'appointments', 'activity', 'local']);
    expect(navFor('barber')).toEqual(['cashier', 'appointments', 'activity']);
    expect(navFor('support')).toEqual(['activity', 'local']);
  });

  it('opens every section an owner can use from its own address', () => {
    for (const section of Object.keys(SECTIONS) as Section[]) {
      expect(resolveSection('owner', SECTIONS[section].path)).toBe(section);
    }
    expect(resolveSection('owner', 'local/equipo/')).toBe('team');
  });

  it('sends a barber to the cashier when the address belongs to the owner', () => {
    for (const path of ['local', 'local/ajustes', 'local/precios', 'local/pausa', 'local/equipo']) expect(resolveSection('barber', path)).toBe('cashier');
    expect(resolveSection('barber', 'cliente')).toBe('customer');
  });

  it('never opens the cashier nor a customer for platform support', () => {
    for (const path of ['', 'cliente']) expect(resolveSection('support', path)).toBe('activity');
    expect(resolveSection('support', 'local/precios')).toBe('prices');
  });

  it('lets a barber see the agenda, not change it, and keeps it from support', () => {
    expect(resolveSection('barber', 'turnos')).toBe('appointments');
    for (const path of ['turnos/nuevo', 'turnos/bloquear']) expect(resolveSection('barber', path)).toBe('appointments');
    for (const path of ['turnos', 'turnos/nuevo']) expect(resolveSection('support', path)).toBe('activity');
    expect(resolveSection('support', 'local/horarios')).toBe('hours');
  });

  it('leaves pausing to the owner: the platform pauses from its own screen', () => {
    expect(resolveSection('owner', 'local/pausa')).toBe('pause');
    expect(resolveSection('support', 'local/pausa')).toBe('local');
  });

  it('opens Mi local for an address of it that no longer exists', () => {
    for (const role of ['owner', 'support'] as const) expect(resolveSection(role, 'local/ajustes')).toBe('local');
  });

  it('falls back to the first section when the address does not exist', () => {
    expect(resolveSection('owner', 'no-existe')).toBe('cashier');
    expect(resolveSection('owner', 'constructor')).toBe('cashier');
    expect(resolveSection('owner', 'clientes')).toBe('cashier'); // old address: the list lives in the cashier
  });

  it('builds addresses without a trailing slash', () => {
    expect(sectionUrl('barberia-a', 'cashier')).toBe('/panel/barberia-a');
    expect(sectionUrl('barberia-a', 'team')).toBe('/panel/barberia-a/local/equipo');
  });

  it('keeps a bar destination marked while one of its inner screens is open', () => {
    expect(SECTIONS.customer.nav).toBe('cashier');
    for (const s of ['prices', 'rewards', 'points', 'identity', 'team', 'pause'] as const) expect(SECTIONS[s].nav).toBe('local');
  });
});
