import { emailSchema, ERROR_MESSAGES } from '@barber/shared';
import { useState } from 'react';
import { useToast } from '../components/toast.ts';
import { ConfirmButton, Failure, Field, InviteLink, Loading } from '../components/ui.tsx';
import { arrivalFocus } from '../lib/focus.ts';
import { api } from '../lib/backend.ts';
import { ROLE_LABEL, shortDate } from '../lib/format.ts';
import { useAction, useData } from '../lib/hooks.ts';
import type { Invite, Panel } from '../lib/types.ts';

export function InviteForm({ shop, onInvited }: { shop: Panel; onInvited: () => void }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('barber');
  const [problem, setProblem] = useState('');
  const [sent, setSent] = useState<Invite | null>(null);
  const { busy, run } = useAction();
  const invite = async () => {
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setProblem(ERROR_MESSAGES.INVALID_EMAIL);
    setProblem('');
    const created = await run(`invite:${parsed.data}`, () => api.invite(shop.id, parsed.data, role), (e) => setProblem(e.userMessage));
    if (!created) return;
    setSent(created);
    setEmail('');
    onInvited();
  };
  return (
    <div className="stack">
      <form className="row" noValidate onSubmit={(e) => { e.preventDefault(); void invite(); }}>
        <Field label="Email" className="grow">{(p) => <input {...p} type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
        <Field label="Rol">
          {(p) => <select {...p} value={role} onChange={(e) => setRole(e.target.value)}><option value="barber">Barbero</option><option value="owner">Dueño</option></select>}
        </Field>
        <button className="btn" disabled={busy}>Invitar</button>
      </form>
      {problem && <p className="error" role="alert">{problem}</p>}
      {sent && <InviteLink key={sent.token} email={sent.email} token={sent.token} />}
    </div>
  );
}

export function TeamTab({ shop, reload: reloadPanel }: { shop: Panel; reload: () => void }) {
  const toast = useToast();
  const { data, error, reload } = useData(`team:${shop.id}`, () => api.team(shop.id));
  const { busy, run } = useAction();
  if (!data) return error ? <Failure error={error} retry={reload} /> : <Loading />;

  const change = async (attempt: string, done: string, action: () => Promise<unknown>) => {
    if (!(await run(attempt, async () => (await action(), true)))) return;
    toast(done);
    reload();
    reloadPanel();
  };

  return (
    <>
      <h2 ref={arrivalFocus}>Equipo</h2>
      <ul className="list">
        {data.members.map((m) => {
          const other = m.role === 'owner' ? 'barber' : 'owner';
          const who = m.display_name ?? m.email;
          return (
            <li key={m.user_id} className="wraps">
              <div><b>{who}</b>{m.is_me && ' (vos)'}<div className="muted small break">{ROLE_LABEL[m.role]} · {m.email}</div></div>
              <div className="actions">
                <ConfirmButton label={who} disabled={busy} onConfirm={() => void change(`role:${m.user_id}`, 'Rol actualizado', () => api.setRole(shop.id, m.user_id, other))}>
                  {`Hacer ${ROLE_LABEL[other].toLowerCase()}`}
                </ConfirmButton>
                <ConfirmButton danger label={who} disabled={busy} confirmText="Sí, quitar" onConfirm={() => void change(`remove:${m.user_id}`, `${who} ya no tiene acceso`, () => api.removeMember(shop.id, m.user_id))}>
                  Quitar
                </ConfirmButton>
              </div>
            </li>
          );
        })}
      </ul>
      {data.invites.length > 0 && (
        <>
          <h3>Invitaciones pendientes</h3>
          <ul className="list">
            {data.invites.map((i) => (
              <li key={i.id} className="wraps">
                <div><b className="break">{i.email}</b><div className="muted small">{ROLE_LABEL[i.role]} · {i.expired ? 'Venció' : 'Vence'} el {shortDate(i.expires_at, shop.timezone)}</div></div>
                <ConfirmButton danger label={i.email} disabled={busy} confirmText="Sí, cancelar" onConfirm={() => void change(`cancel:${i.id}`, 'Invitación cancelada', () => api.cancelInvite(shop.id, i.id))}>Cancelar</ConfirmButton>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3>Invitar a alguien</h3>
      <p className="small muted">Para reenviar una invitación, invitá de nuevo al mismo email: el link anterior deja de servir.</p>
      <InviteForm shop={shop} onInvited={reload} />
    </>
  );
}
