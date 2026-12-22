import { z } from 'zod';
import { ERROR_MESSAGES } from './errors.ts';
import { normalizePhone } from './phone.ts';

const hasMarkup = (s: string) => /[<>\p{Cc}]/u.test(s);
const text = (min: number, max: number, message: string) =>
  z
    .string()
    .trim()
    .min(min, message)
    .max(max, message)
    .refine((s) => !hasMarkup(s), 'No uses los signos < ni >.');
const integer = (min: number, max: number, message: string) =>
  z.number(message).int(message).min(min, message).max(max, message);

/** Accepts any usual way of writing a phone and outputs E.164. */
export const phoneSchema = z
  .string()
  .max(40, ERROR_MESSAGES.INVALID_PHONE)
  .transform((value, ctx) => {
    const phone = normalizePhone(value);
    if (phone) return phone;
    ctx.addIssue({ code: 'custom', message: ERROR_MESSAGES.INVALID_PHONE });
    return z.NEVER;
  });

export const customerNameSchema = text(1, 40, ERROR_MESSAGES.INVALID_NAME);
export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email(ERROR_MESSAGES.INVALID_EMAIL));

const points = integer(0, 1000, 'Usá un número entre 0 y 1000.');

export const rewardSchema = z.object({
  id: z.string().optional(),
  name: text(2, 40, 'El nombre del premio va de 2 a 40 letras.'),
  description: text(0, 80, 'El detalle del premio tiene hasta 80 letras.').nullish(),
  cost: integer(1, 100000, 'El costo del premio va de 1 a 100.000 puntos.'),
});

export const serviceSchema = z.object({
  id: z.string().optional(),
  name: text(2, 40, 'El nombre del servicio va de 2 a 40 letras.'),
  price: integer(0, 10000000, 'El precio va de $ 0 a $ 10.000.000, sin centavos.'),
  // Optional, without a default: a default would overwrite the saved duration.
  duration_minutes: integer(5, 240, 'Un servicio dura entre 5 y 240 minutos.').multipleOf(5, 'La duración va de a 5 minutos.').optional(),
});

export const settingsSchema = z.object({
  name: text(2, 40, 'El nombre de la barbería va de 2 a 40 letras.'),
  tagline: text(0, 30, 'La frase tiene hasta 30 letras.').nullish(),
  brand_color: z.string().regex(/^#[0-9a-f]{6}$/i, 'Elegí un color válido.'),
  pts_per_visit: points,
  pts_per_referral: points,
  pts_welcome: points,
  visit_cooldown_minutes: integer(0, 1440, 'El tiempo entre cortes va de 0 a 1440 minutos.'),
  rewards: z.array(rewardSchema).max(20, ERROR_MESSAGES.TOO_MANY_REWARDS),
  services: z.array(serviceSchema).max(30, ERROR_MESSAGES.TOO_MANY_SERVICES),
});
export type Settings = z.infer<typeof settingsSchema>;

export const lookupRequestSchema = z.object({
  slug: z.string().max(40),
  phone: phoneSchema,
  verificationToken: z.string().max(2048).optional(),
});

const publicRewardSchema = z.object({ name: z.string(), description: z.string().nullable(), cost: z.number() });

/** Strict: an extra field coming from the database is a privacy bug, not a bonus. */
export const lookupResponseSchema = z.union([
  z.strictObject({ status: z.enum(['rate_limited', 'verify', 'invalid_phone']) }),
  z.strictObject({ status: z.literal('ok'), found: z.literal(false) }),
  z.strictObject({
    status: z.literal('ok'),
    found: z.literal(true),
    paused: z.boolean(),
    first_name: z.string(),
    points: z.number(),
    next_reward: z.strictObject({ name: z.string(), cost: z.number() }).nullable(),
    rewards: z.array(publicRewardSchema),
    recent: z
      .array(
        z.strictObject({
          type: z.enum(['visit', 'referral', 'welcome', 'redeem', 'adjust', 'void']),
          points: z.number(),
          at: z.string(),
          reward: z.string().nullable(),
        }),
      )
      .max(6),
  }),
]);
export type LookupResponse = z.infer<typeof lookupResponseSchema>;

// ---------------------------------------------------------- appointments

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Completá las horas de cada franja.');

/** The week of one person. The database checks the same. */
export const weekSchema = z
  .array(z.object({
    weekday: z.number().int().min(0).max(6),
    opens: time.regex(/[05]$/, 'Las horas van de a 5 minutos.'),
    closes: time.regex(/[05]$/, 'Las horas van de a 5 minutos.'),
  }))
  .refine((hours) => hours.every((h) => h.closes > h.opens), 'La hora de cierre tiene que ser después de la de apertura.')
  .refine(
    (hours) => hours.every((a, i) => hours.every((b, j) => i === j || a.weekday !== b.weekday || a.closes <= b.opens || b.closes <= a.opens)),
    'Hay dos franjas del mismo día que se pisan.',
  );
export type Week = z.infer<typeof weekSchema>;

/** Date and time are the ones of the shop, whatever the clock of the phone says. */
export const appointmentRequestSchema = z.object({
  slug: z.string().max(40),
  phone: phoneSchema,
  service: z.uuid(),
  /** Null: whoever is free. */
  staff: z.uuid().nullable(),
  date: z.iso.date(),
  time,
  key: z.uuid(),
  verificationToken: z.string().max(2048).optional(),
});

export const publicAppointmentSchema = z.strictObject({
  state: z.enum(['pending', 'confirmed', 'rejected', 'cancelled', 'expired']),
  starts_at: z.string(),
  service: z.string(),
  staff: z.string().nullable(),
});
export type PublicAppointment = z.infer<typeof publicAppointmentSchema>;

/** Strict, like the points lookup: it is read by people without an account. */
export const appointmentResponseSchema = z.union([
  z.strictObject({ status: z.literal('ok'), appointment: publicAppointmentSchema }),
  z.strictObject({
    status: z.enum(['invalid_phone', 'invalid', 'rate_limited', 'verify', 'not_registered', 'paused', 'limit', 'slot_taken']),
  }),
]);
export type AppointmentResponse = z.infer<typeof appointmentResponseSchema>;
