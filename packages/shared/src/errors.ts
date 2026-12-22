/** Stable error codes raised by the database, with the text shown to people. */
export const ERROR_MESSAGES = {
  NOT_MEMBER: 'No tenés acceso a esta barbería.',
  NOT_OWNER: 'Esto solo lo puede hacer el dueño.',
  NOT_ADMIN: 'Esto solo lo puede hacer el administrador de la plataforma.',
  SHOP_PAUSED: 'La barbería está en pausa: no se registran movimientos.',
  PLATFORM_HOLD: 'La pausa la puso Barber Club. Escribinos para reactivarla.',
  CUSTOMER_NOT_FOUND: 'No encontramos a ese cliente.',
  DUPLICATE_PHONE: 'Ese teléfono ya está en el club.',
  INVALID_PHONE: 'Revisá el número. Agregá el código de área, por ejemplo 11.',
  INVALID_NAME: 'Escribí el nombre (hasta 40 letras).',
  CONSENT_REQUIRED: 'Falta que el cliente acepte guardar sus datos.',
  COOLDOWN: 'Ya se le sumó un corte hace poco.',
  INSUFFICIENT_POINTS: 'No alcanzan los puntos.',
  REWARD_INACTIVE: 'Ese premio ya no está disponible.',
  ADJUST_LIMIT: 'El ajuste puede ser de hasta 500 puntos.',
  NOTE_REQUIRED: 'Escribí el motivo.',
  ALREADY_VOIDED: 'Ese movimiento ya está anulado.',
  VOID_NEGATIVE: 'No se puede anular: el cliente ya usó esos puntos y quedaría en negativo.',
  TOO_MANY_REWARDS: 'Podés tener hasta 20 premios.',
  TOO_MANY_SERVICES: 'Podés tener hasta 30 servicios.',
  SLOT_TAKEN: 'Ese horario se acaba de ocupar. Elegí otro.',
  OUTSIDE_HOURS: 'Ese horario está fuera de la atención.',
  PAST_TIME: 'Esa hora ya pasó. Elegí otra.',
  APPOINTMENT_LIMIT: 'Ya tenés 2 turnos pedidos. Para otro, hablá con la barbería.',
  APPOINTMENT_CLOSED: 'Ese turno ya venció o ya se respondió.',
  STAFF_UNAVAILABLE: 'Esa persona ya no toma turnos.',
  LAST_OWNER: 'Tiene que quedar al menos un dueño.',
  INVALID_EMAIL: 'Revisá el email.',
  ALREADY_MEMBER: 'Esa persona ya está en el equipo.',
  INVITE_LIMIT: 'Llegaste al máximo de 10 invitaciones por día.',
  INVITE_NOT_FOUND: 'Esta invitación no existe o fue reemplazada por otra.',
  INVITE_EXPIRED: 'La invitación venció. Pedile al dueño que te mande otra.',
  INVITE_USED: 'Esta invitación ya se usó.',
  INVITE_EMAIL_MISMATCH: 'La invitación es para otro email. Entrá con el email invitado.',
  SLUG_TAKEN: 'Ese nombre de link ya existe o no es válido.',
  INVALID_INPUT: 'Revisá los datos: hay un valor que no es válido.',
  FORBIDDEN: 'No tenés permiso para hacer esto.',
  UNAUTHENTICATED: 'Tu sesión terminó. Volvé a entrar.',
  OFFLINE: 'No hay conexión. Probá de nuevo en un momento.',
  UNEXPECTED: 'Algo salió mal. Probá de nuevo en un momento.',
} as const;

export type ErrorCode = keyof typeof ERROR_MESSAGES;

export const isErrorCode = (value: unknown): value is ErrorCode =>
  typeof value === 'string' && Object.hasOwn(ERROR_MESSAGES, value);

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly detail: string | undefined;
  constructor(code: ErrorCode, detail?: string) {
    super(code);
    this.code = code;
    this.detail = detail;
  }
  get userMessage(): string {
    if (this.code === 'COOLDOWN' && this.detail) {
      const minutes = Number(this.detail);
      const wait = minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
      return `${ERROR_MESSAGES.COOLDOWN} Se puede sumar otro en ${wait}.`;
    }
    return ERROR_MESSAGES[this.code];
  }
}
