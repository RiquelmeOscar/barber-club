import { normalizePhone } from '@barber/shared';

/**
 * Reads what was typed in the only search box. A complete phone is searched normalized, so it is
 * found however it is written; anything else is a name or a piece of a phone.
 */
export function readSearch(text: string): { query: string; phone: string | null } {
  const phone = normalizePhone(text);
  return { query: phone ?? text.trim(), phone };
}
