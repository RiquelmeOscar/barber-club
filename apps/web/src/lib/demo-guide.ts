/**
 * What a tester of the demo needs: what to type for each profile and what to try there.
 * Only sample data from supabase/seed.sql (tests/demo-guide.test.ts checks it).
 */
export interface GuideProfile {
  role: 'owner' | 'barber' | 'customer' | 'admin';
  title: string;
  shop?: string;
  enter:
    | { kind: 'email'; email: string }
    | { kind: 'phone'; slug: string; phones: { phone: string; name: string }[] };
  tries: string[];
  note?: string;
}

export const DEMO_GUIDE: GuideProfile[] = [
  {
    role: 'owner',
    title: 'Dueño',
    shop: 'Barbería A',
    enter: { kind: 'email', email: 'owner-a@example.test' },
    tries: [
      'En Caja, buscá a Lucas y sumale un corte.',
      'Canjeá un premio con Joaquín, que tiene puntos de sobra.',
      'En Turnos, aceptá el pedido de Lucas y anotale un turno a Martina.',
      'En Actividad, anulá un movimiento. En la ficha de un cliente, ajustá sus puntos.',
      'En Mi local, cambiá premios y precios, invitá a alguien al equipo y mirá la tarjeta con el QR.',
    ],
  },
  {
    role: 'barber',
    title: 'Barbero',
    shop: 'Barbería A',
    enter: { kind: 'email', email: 'barber-a@example.test' },
    tries: [
      'Anotá un cliente nuevo con un teléfono inventado, por ejemplo 11 5555-0150.',
      'Sumale un corte y probá sumarle otro enseguida: no te deja.',
      'Canjeá un premio y mirá el registro en Actividad.',
      'En Turnos, mirá tu agenda del próximo día hábil.',
    ],
    note: 'El barbero no puede corregir, configurar ni invitar: eso es del dueño.',
  },
  {
    role: 'customer',
    title: 'Cliente',
    shop: 'Barbería A',
    enter: {
      kind: 'phone',
      slug: 'barberia-a',
      phones: [
        { phone: '11 5555-0101', name: 'Lucas' },
        { phone: '11 5555-0102', name: 'Martina' },
        { phone: '11 5555-0103', name: 'Joaquín' },
      ],
    },
    tries: [
      'Mirá tus puntos y cuánto te falta para el próximo premio.',
      'Pedí un turno, aceptalo como dueño en otra pestaña y volvé a mirar.',
      'Abrí la misma página con otro teléfono de la lista.',
    ],
    note: 'El cliente no tiene cuenta: entra con el QR de la barbería y su teléfono.',
  },
  {
    role: 'admin',
    title: 'Administrador',
    enter: { kind: 'email', email: 'platform-admin@example.test' },
    tries: ['Creá una barbería nueva, pausala o entrá como soporte.'],
  },
];

/** The customer page of a shop on this same site, for the QR of the guide. */
export const guideQrUrl = (origin: string, slug: string) => `${origin.replace(/\/$/, '')}/b/${slug}`;
