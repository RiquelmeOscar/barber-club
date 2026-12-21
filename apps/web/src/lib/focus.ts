/**
 * Ref for the heading of a screen: when the heading appears, it takes the focus, so keyboards and
 * screen readers start on the new screen instead of at the top of the document (AUDIT.md, P3).
 * A field that took the focus on purpose (autoFocus) keeps it.
 */
export function arrivalFocus(heading: HTMLElement | null) {
  if (!heading) return;
  const active = document.activeElement;
  if (active instanceof HTMLElement && active.matches('input, textarea, select')) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}
