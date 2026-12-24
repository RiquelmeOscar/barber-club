import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '../lib/backend.ts';
import { DemoBar } from './DemoBar.tsx';
import { Chevron, Icon } from './Icon.tsx';
import { Scene, type Photo } from './Scene.tsx';

/** One line header for the team screens. Touching the title opens a menu with what is not daily work. */
export function TopBar({ photo, title, tag, page, children }: { photo: Photo; title: string; tag?: string; page?: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => dialog.current?.close();
  useEffect(() => {
    document.title = `${page ? `${page} · ` : ''}${title} · Barber Club`;
  }, [page, title]);
  return (
    <header className="topbar">
      <Scene photo={photo} />
      {tag && <DemoBar role={tag} place={title} onExit={() => void api.signOut()} />}
      <div className="topbar-in">
        <h1>
          <button type="button" aria-haspopup="dialog" onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
            <span className="round"><Icon name="user" /></span>
            <span className="name">{title}</span>
            <Chevron />
          </button>
        </h1>
        {tag && <span className="tag shrink">{tag}</span>}
      </div>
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
