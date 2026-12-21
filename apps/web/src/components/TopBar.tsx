import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '../lib/backend.ts';
import { DemoBar } from './DemoBar.tsx';

/** One line header for the team screens. Touching the title opens a menu with what is not daily work. */
export function TopBar({ title, tag, page, children }: { title: string; tag?: string; page?: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => dialog.current?.close();
  useEffect(() => {
    document.title = `${page ? `${page} · ` : ''}${title} · Barber Club`;
  }, [page, title]);
  return (
    <header className="topbar">
      <div className="topbar-in">
        <h1>
          <button type="button" aria-haspopup="dialog" onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
            <span className="name">{title}</span>
            <svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" /></svg>
          </button>
        </h1>
        {tag && <span className="role">{tag}</span>}
      </div>
      <div className="pole" />
      {tag && <DemoBar role={tag} place={title} onExit={() => void api.signOut()} />}
      {/* The browser's own dialog traps the focus, closes with Escape and returns the focus. */}
      <dialog ref={dialog} className="sheet" aria-label={`Menú de ${title}`} onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && close()}>
        <div className="sheet-in">
          <div className="sheet-top">
            <h2>{title}</h2>
            <button className="btn ghost" type="button" onClick={close}>Cerrar</button>
          </div>
          {/* Mounted when opened, so it loads only if needed. Following any link closes it. */}
          {open && <div onClick={(e) => (e.target as Element).closest('a') && close()}>{children}</div>}
        </div>
      </dialog>
    </header>
  );
}
