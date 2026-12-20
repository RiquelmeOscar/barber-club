/** Public demo build (GitHub Pages): the database runs inside each visitor's browser. */
export const DEMO = import.meta.env.VITE_DEMO === 'true';
/** The profile picker without a password: only on this computer or in the demo, never with real data. */
export const SHOW_TEST_PROFILES = import.meta.env.DEV || DEMO;
/** Folder the app is served from, without the trailing slash ('' at the root). */
export const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Absolute address of a page of this app, for links that leave the router. */
export const appUrl = (path: string) => `${location.origin}${BASE_PATH}${path}`;
