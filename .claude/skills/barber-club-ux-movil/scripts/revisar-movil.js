// Paste in the browser console (or run with the browser tool) on each changed screen.
// Mechanical checks only: it cannot tell whether the screen is easy to understand.
(() => {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  };
  const name = (el) =>
    (el.getAttribute('aria-label') || el.labels?.[0]?.textContent || el.textContent || el.type || el.tagName)
      .trim()
      .slice(0, 50);
  // Links inside a sentence are exempt from the size rule. A checkbox counts with its label.
  const inSentence = (el) => el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.closest('p');
  const box = (el) => ((el.type === 'checkbox' || el.type === 'radio') && el.closest('label')) || el;

  const controls = [...document.querySelectorAll('a[href], button, input, select, textarea, summary')].filter(visible);
  const small = controls
    .filter((el) => !inSentence(el))
    .map((el) => ({ el, r: box(el).getBoundingClientRect() }))
    .filter(({ r }) => r.height < 43.5 || r.width < 43.5)
    .map(({ el, r }) => `${name(el)}: ${Math.round(r.width)}×${Math.round(r.height)}`);

  const typed = controls.filter((el) => /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName));
  const tinyText = typed.filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16).map(name);
  const unlabeled = typed.filter((el) => !el.labels?.length && !el.getAttribute('aria-label')).map((el) => el.outerHTML.slice(0, 80));
  const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  const main = [...document.querySelectorAll('main .btn:not(.ghost)')].filter(visible).map(name);

  return {
    ok: overflow <= 0 && !small.length && !tinyText.length && !unlabeled.length,
    viewport: `${innerWidth}×${innerHeight}`,
    overflowPx: overflow,
    smallControls: small,
    inputsUnder16px: tinyText,
    inputsWithoutLabel: unlabeled,
    // For comparing before and after. More than one main button usually means they compete.
    screensTall: +(document.documentElement.scrollHeight / innerHeight).toFixed(1),
    fields: typed.length,
    mainButtons: main,
  };
})();
