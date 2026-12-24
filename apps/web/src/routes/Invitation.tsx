import { customerNameSchema, ERROR_MESSAGES, type AppError } from '@barber/shared';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useToast } from '../components/toast.ts';
import { Field, Hero } from '../components/ui.tsx';
import { api } from '../lib/backend.ts';
import { useAction, useData } from '../lib/hooks.ts';

export default function Invitation() {
  const token = useLocation().hash.slice(1);
  const navigate = useNavigate();
  const toast = useToast();
  const me = useData('me', api.me);
  const [name, setName] = useState('');
  const [problem, setProblem] = useState('');
  const { busy, run } = useAction();

  const accept = async () => {
    const parsed = customerNameSchema.safeParse(name);
    if (!parsed.success) {
      setProblem(ERROR_MESSAGES.INVALID_NAME);
      return;
    }
    const shop = await run('accept', () => api.acceptInvite(token, parsed.data), (e: AppError) => setProblem(e.userMessage));
    if (!shop) return;
    toast(`Ya sos parte de ${shop.name}`);
    void navigate(`/panel/${shop.slug}`, { replace: true });
  };

  return (
    <>
      <Hero photo="tools" eyebrow="Invitación" title="Sumate al equipo" narrow />
      <main className="wrap">
        <section className="panel">
          {me.data && <p className="muted small break">Entraste como {me.data.email}</p>}
          <form className="stack" onSubmit={(e) => { e.preventDefault(); void accept(); }}>
            <Field label="Tu nombre" hint="Aparece junto a cada movimiento que registres.">
              {(p) => <input {...p} required maxLength={40} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />}
            </Field>
            {problem && <p className="error" role="alert">{problem}</p>}
            <div className="actions">
              <button className="btn" disabled={busy}>Aceptar invitación</button>
              <button className="btn ghost" type="button" onClick={() => void api.switchUser()}>Entrar con otro email</button>
            </div>
          </form>
        </section>
      </main>
    </>
  );
}
