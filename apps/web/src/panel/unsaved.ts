/** The app itself always redirects with REPLACE (after saving, or when the session ends): that is never stopped. */
export const losesChanges = (dirty: boolean, from: string, to: string, action: string): boolean =>
  dirty && from !== to && action !== 'REPLACE';
