import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';
import { losesChanges } from './unsaved.ts';

/** Asks before leaving a screen with unsaved changes. Closing the tab or reloading uses the browser's own question. */
export function UnsavedGuard({ dirty }: { dirty: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const blocker = useBlocker(({ currentLocation, nextLocation, historyAction }) =>
    losesChanges(dirty, currentLocation.pathname, nextLocation.pathname, historyAction));
  const asking = blocker.state === 'blocked';

  useEffect(() => {
    if (asking) dialog.current?.showModal();
    else dialog.current?.close();
  }, [asking]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="unsaved-title" onClose={() => blocker.state === 'blocked' && blocker.reset()}>
      <div className="sheet-in stack">
        <h2 id="unsaved-title">Tenés cambios sin guardar</h2>
        <p>Si salís ahora, se pierden.</p>
        <button className="btn big" type="button" onClick={() => blocker.reset?.()}>Seguir editando</button>
        <button className="btn ghost" type="button" onClick={() => blocker.proceed?.()}>Salir sin guardar</button>
      </div>
    </dialog>
  );
}
