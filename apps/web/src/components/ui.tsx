import type { AppError } from '@barber/shared';
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { appUrl, DEMO } from '../lib/env.ts';
import { Icon } from './Icon.tsx';
import { Scene, type Photo } from './Scene.tsx';
import { ToastContext, type ShowToast } from './toast.ts';

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState({ text: '', kind: 'ok', on: false });
  const timer = useRef<number>(undefined);
  const show = useCallback<ShowToast>((text, kind = 'ok') => {
    window.clearTimeout(timer.current);
    setToast({ text, kind, on: true });
    timer.current = window.setTimeout(() => setToast((t) => ({ ...t, on: false })), kind === 'error' ? 5500 : 3400);
  }, []);
  return (
    <ToastContext value={show}>
      {children}
      <div className={`toast ${toast.kind === 'error' ? 'error' : ''} ${toast.on ? 'on' : ''}`} role="status" aria-live="polite">
        {toast.text && <Icon name={toast.kind === 'error' ? 'alert' : 'check'} />}
        <span>{toast.text}</span>
      </div>
    </ToastContext>
  );
}

interface HeroProps {
  photo: Photo;
  eyebrow: string;
  title: string;
  color?: string;
  narrow?: boolean;
  /** The name becomes one line of brand, to leave the header to what comes in `children`. */
  brand?: boolean;
  children?: ReactNode;
}
export function Hero({ photo, eyebrow, title, color, narrow, brand, children }: HeroProps) {
  useEffect(() => {
    document.title = title === 'Barber Club' ? title : `${title} · Barber Club`;
  }, [title]);
  return (
    <header className={`hero ${brand ? 'brand' : ''}`} style={color ? ({ '--shop': color } as CSSProperties) : undefined}>
      <Scene photo={photo} />
      <div className={`hero-in ${narrow ? 'narrow' : ''}`}>
        {!brand && <div className="eyebrow">{eyebrow}</div>}
        <h1>{brand && <Icon name="cut" />}<span>{title}</span></h1>
        {children}
      </div>
    </header>
  );
}

/** Nothing to show yet. `level` follows the heading above it: 2 under the page title, 3 inside a section. */
export function Empty({ title, children, level = 2 }: { title: string; children?: ReactNode; level?: 1 | 2 | 3 }) {
  const Heading = `h${level}` as const;
  return (
    <div className="empty">
      <Heading className="empty-title">{title}</Heading>
      {children}
    </div>
  );
}

/** Full page message: not found, no access, loading or failure. */
export function Message({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className="wrap">
      <div className="panel">
        <Empty title={title} level={1}>{children}</Empty>
      </div>
    </main>
  );
}

export const Loading = () => <p className="muted" role="status">Cargando…</p>;

export function Failure({ error, retry }: { error: AppError; retry?: () => void }) {
  return (
    <div className="stack" role="alert">
      <p>{error.userMessage}</p>
      {retry && (
        <div>
          <button className="btn ghost" type="button" onClick={retry}>
            Reintentar
          </button>
        </div>
      )}
    </div>
  );
}

export function PageFailure({ error, retry }: { error: AppError; retry: () => void }) {
  const denied = error.code === 'NOT_MEMBER' || error.code === 'NOT_ADMIN';
  return (
    <Message title={denied ? 'No tenés acceso' : 'No pudimos cargar esta pantalla'}>
      <p>{error.userMessage}</p>
      <div className="actions center">
        {!denied && (
          <button className="btn" type="button" onClick={retry}>
            Reintentar
          </button>
        )}
        <Link className="btn ghost" to="/">
          Ir al inicio
        </Link>
      </div>
    </Message>
  );
}

interface FieldProps {
  label: string;
  hint?: ReactNode;
  children: (props: { id: string; 'aria-describedby'?: string }) => ReactNode;
  className?: string;
}
export function Field({ label, hint, children, className }: FieldProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
      {hint && (
        <div className="muted small mt-2" id={`${id}-hint`}>
          {hint}
        </div>
      )}
    </div>
  );
}

interface ConfirmButtonProps {
  children: ReactNode;
  onConfirm: () => void;
  disabled?: boolean;
  danger?: boolean;
  confirmText?: string;
  label?: string;
}
/** First tap arms it, second tap runs it. Goes back by itself after 4 seconds. */
export function ConfirmButton({ children, onConfirm, disabled, danger, confirmText = 'Confirmar', label }: ConfirmButtonProps) {
  const [armed, setArmed] = useState(false);
  const armedAt = useRef(0);
  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(timer);
  }, [armed]);
  return (
    <button
      type="button"
      className={`btn ${armed ? `armed ${danger ? 'danger' : ''}` : 'ghost'}`}
      disabled={disabled}
      aria-label={label && `${armed ? confirmText : children}: ${label}`}
      onClick={() => {
        if (!armed) {
          armedAt.current = performance.now();
          setArmed(true);
        } else if (performance.now() - armedAt.current > 350) {
          // a double tap must not arm and confirm in one go
          setArmed(false);
          onConfirm();
        }
      }}
    >
      {armed ? confirmText : children}
    </button>
  );
}

/** Asks for a reason right where the action is, for operations that require one. */
export function ReasonForm({ label, submit, busy, onSubmit, onCancel }: {
  label: string;
  submit: string;
  busy: boolean;
  onSubmit: (reason: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState('');
  return (
    <form
      className="row full-row"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(reason.trim());
      }}
    >
      <Field label={label} className="grow">
        {(p) => <input {...p} autoFocus required maxLength={120} value={reason} onChange={(e) => setReason(e.target.value)} autoComplete="off" />}
      </Field>
      <button className="btn" disabled={busy || !reason.trim()}>
        {submit}
      </button>
      <button className="btn ghost" type="button" onClick={onCancel}>
        Cancelar
      </button>
    </form>
  );
}

/** Local stand-in for the invitation email. */
export function InviteLink({ email, token }: { email: string; token: string }) {
  const [copied, setCopied] = useState(false);
  const url = appUrl(`/invitacion#${token}`);
  return (
    <div className="note stack" role="status">
      <p className="break">
        <b>Invitación lista para {email}.</b>{' '}
        {DEMO
          ? 'En la demostración no se envía ningún email y el link solo funciona en este navegador: abrilo en otra pestaña y entrá con ese email.'
          : 'En modo local no se envía ningún email: pasale este link.'}{' '}
        Sirve una sola vez y vence en 7 días.
      </p>
      <p className="small break">{url}</p>
      <div className="actions">
        <button
          type="button"
          className="btn ghost"
          onClick={() => void navigator.clipboard.writeText(url).then(() => setCopied(true), () => setCopied(false))}
        >
          {copied ? 'Copiado' : 'Copiar link'}
        </button>
        <a className="btn ghost" href={url} target="_blank" rel="noopener">
          Abrir en otra pestaña
        </a>
      </div>
    </div>
  );
}
