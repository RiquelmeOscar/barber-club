import { emailSchema, ERROR_MESSAGES } from '@barber/shared';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import DemoGuide from '../components/DemoGuide.tsx';
import { Field, Hero } from '../components/ui.tsx';
import { api } from '../lib/backend.ts';
import { landing, lastShop } from '../lib/entry.ts';
import { SHOW_TEST_PROFILES } from '../lib/env.ts';
import { useAction } from '../lib/hooks.ts';

type Enter = (email: string) => void;

export default function Login() {
  const navigate = useNavigate();
  const next = (useLocation().state as { next?: string } | null)?.next;
  const invited = next?.startsWith('/invitacion');
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState('');
  const { busy, run } = useAction();

  const enter: Enter = (address) => {
    const parsed = emailSchema.safeParse(address);
    if (!parsed.success) {
      setProblem(ERROR_MESSAGES.INVALID_EMAIL);
      return;
    }
    setProblem('');
    void run(`sign-in:${parsed.data}`, async () => {
      await api.signIn(parsed.data);
      void navigate(next ?? landing(await api.me(), lastShop.get()), { replace: true });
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
        {SHOW_TEST_PROFILES && <DemoGuide toLogin={false} />}
      </main>
    </>
  );
}
