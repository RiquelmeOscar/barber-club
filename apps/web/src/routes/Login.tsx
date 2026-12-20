import { emailSchema, ERROR_MESSAGES } from '@barber/shared';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Failure, Field, Hero, Loading } from '../components/ui.tsx';
import { api } from '../lib/backend.ts';
import { groupTestUsers, landing, lastShop } from '../lib/entry.ts';
import { DEMO, SHOW_TEST_PROFILES } from '../lib/env.ts';
import { ROLE_LABEL } from '../lib/format.ts';
import { useAction, useData } from '../lib/hooks.ts';

type Enter = (email: string, target?: string) => void;

/** Only while local: every profile of every shop one touch away. */
function Demo({ busy, enter }: { busy: boolean; enter: Enter }) {
  const { data, error, reload } = useData('test-users', api.testUsers);
  if (!data) return error ? <Failure error={error} retry={reload} /> : <Loading />;
  const { shops, others } = groupTestUsers(data);
  const button = (email: string, text: string, target?: string) => (
    <button key={email} className="btn ghost" type="button" disabled={busy} onClick={() => enter(email, target)} title={email} aria-label={`${text}, entrar como ${email}`}>{text}</button>
  );
  return (
    <>
      {shops.map((s) => (
        <div key={s.slug}>
          <h3>{s.name}</h3>
          <div className="actions">
            {s.people.map((p) => button(p.email, ROLE_LABEL[p.role], `/panel/${s.slug}`))}
            <Link className="btn ghost" to={`/b/${s.slug}`} aria-label={`Cliente de ${s.name}`}>Cliente</Link>
          </div>
        </div>
      ))}
      {others.length > 0 && (
        <>
          <h3>Cuentas sin barbería</h3>
          <div className="actions">{others.map((u) => button(u.email, u.is_admin ? 'Administrador' : u.email))}</div>
        </>
      )}
    </>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const next = (useLocation().state as { next?: string } | null)?.next;
  const invited = next?.startsWith('/invitacion');
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState('');
  const { busy, run } = useAction();

  const enter: Enter = (address, target) => {
    const parsed = emailSchema.safeParse(address);
    if (!parsed.success) {
      setProblem(ERROR_MESSAGES.INVALID_EMAIL);
      return;
    }
    setProblem('');
    void run(`sign-in:${parsed.data}`, async () => {
      await api.signIn(parsed.data);
      // A demo user goes to the shop that was touched, not to the page of whoever was here before.
      const to = invited ? next : (target ?? next);
      void navigate(to ?? landing(await api.me(), lastShop.get()), { replace: true });
    });
  };

  return (
    <>
      <Hero eyebrow="Acceso del equipo" title="Entrar" narrow />
      <main className="wrap">
        <section className="panel">
          {invited && <p className="note">Para aceptar la invitación, entrá con el mismo email al que te invitaron.</p>}
          <form className="row" noValidate onSubmit={(e) => { e.preventDefault(); enter(email); }}>
            <Field label="Tu email" className="grow">
              {(p) => <input {...p} type="email" autoComplete="email" placeholder="nombre@ejemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} />}
            </Field>
            <button className="btn" disabled={busy}>Entrar</button>
          </form>
          {problem && <p className="error" role="alert">{problem}</p>}
        </section>
        {SHOW_TEST_PROFILES && (
          <section className="panel">
            <h2>Demostración</h2>
            <p className="muted small">
              {DEMO
                ? 'Elegí con quién entrar, sin contraseña. Los datos son de ejemplo y lo que cambies queda guardado solo en este navegador. Cada pestaña tiene su propia sesión.'
                : 'Solo en esta computadora: elegí con quién entrar, sin contraseña. Cada pestaña tiene su propia sesión.'}
            </p>
            <Demo busy={busy} enter={enter} />
          </section>
        )}
      </main>
    </>
  );
}
