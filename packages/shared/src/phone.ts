import { parsePhoneNumberFromString } from 'libphonenumber-js';

/**
 * E.164, Argentina by default. Returns null when the number is not valid.
 *
 * libphonenumber reads "11 5555 1234" as a landline (+541155551234). Customers use mobiles,
 * so every Argentine geographic number is stored with the mobile 9. This also settles PH-04:
 * "+54 11 5555 1234" is the same customer as "+54 9 11 5555 1234".
 */
export function normalizePhone(input: string): string | null {
  const parsed = parsePhoneNumberFromString(input.trim(), 'AR');
  if (!parsed?.isValid()) return null;
  if (parsed.countryCallingCode !== '54') return parsed.number;
  const national = parsed.nationalNumber.replace(/^9(?=\d{10}$)/, '');
  return /^(11|2\d|3\d)\d{8}$/.test(national) ? `+549${national}` : null;
}

/** "+5491155551234" -> "11 5555-1234". Foreign numbers keep their country code. */
export function formatPhone(e164: string | null): string {
  if (!e164) return '';
  const national = /^\+549(\d{10})$/.exec(e164)?.[1];
  const parsed = parsePhoneNumberFromString(national ? `+54${national}` : e164);
  if (!parsed) return e164;
  return national ? parsed.formatNational().replace(/^0/, '') : parsed.formatInternational();
}
