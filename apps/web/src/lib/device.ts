// What the customer page keeps on this device, per shop: the phone, and the keys of the
// appointments asked from here. A key is the only way to see an answer: it is never shown nor sent
// anywhere but to the server.
const phoneKey = (slug: string) => `barber-club-phone-${slug}`;
const requestsKey = (slug: string) => `barber-club-turnos-${slug}`;
const MAX_REQUESTS = 10;

function read(name: string): string {
  try {
    return localStorage.getItem(name) ?? '';
  } catch {
    return '';
  }
}
function write(name: string, value: string | null) {
  try {
    if (value) localStorage.setItem(name, value);
    else localStorage.removeItem(name);
  } catch {
    // storage blocked: it is simply not remembered
  }
}

export const rememberedPhone = (slug: string) => read(phoneKey(slug));
export const rememberPhone = (slug: string, phone: string) => write(phoneKey(slug), phone);

export const requests = (slug: string): string[] => read(requestsKey(slug)).split(',').filter(Boolean);
const saveRequests = (slug: string, keys: string[]) => write(requestsKey(slug), keys.slice(-MAX_REQUESTS).join(','));
/** Before sending: if the answer gets lost on the way, the request can still be found. */
export const rememberRequest = (slug: string, key: string) => saveRequests(slug, [...requests(slug).filter((k) => k !== key), key]);
export const forgetRequest = (slug: string, key: string) => saveRequests(slug, requests(slug).filter((k) => k !== key));

/** Another person is going to use this page. */
export function forgetPerson(slug: string) {
  write(phoneKey(slug), null);
  write(requestsKey(slug), null);
}
