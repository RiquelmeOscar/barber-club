import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useToast } from '../components/toast.ts';
import { api } from '../lib/backend.ts';
import type { Panel } from '../lib/types.ts';
import { IdentityFields, RewardsFields, RewardTemplates, RulesFields, ServicesFields, SETTINGS_PARTS } from './fields.tsx';
import { InviteForm } from './Team.tsx';
import { useSaveSettings } from './useSaveSettings.ts';

const STEPS = ['Tu barbería', 'Reglas de puntos', 'Premios', 'Servicios y precios', 'Equipo'];
const STEP_KEYS = [SETTINGS_PARTS.identity.keys, SETTINGS_PARTS.points.keys, SETTINGS_PARTS.rewards.keys, SETTINGS_PARTS.prices.keys];

/** First run for a new owner. Every step is saved, so it can be resumed later. */
export function Setup({ shop, reload }: { shop: Panel; reload: () => void }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const { draft, setDraft, problem, busy, run, save } = useSaveSettings(shop, STEP_KEYS[step] ?? []);
  const fields = { draft, setDraft };
  const last = step === STEPS.length - 1;

  const next = async () => {
    if (!last) {
      if (await save()) setStep(step + 1);
      return;
    }
    if (!(await run('complete', async () => (await api.completeSetup(shop.id), true)))) return;
    toast('¡Listo! Tu club ya funciona');
    reload();
    void navigate(`/tarjeta/${shop.slug}`);
  };

  return (
    <section className="panel">
      <p className="muted small">Paso {step + 1} de {STEPS.length}</p>
      <h2>{STEPS[step]}</h2>
      <div className="steps" aria-hidden="true">{STEPS.map((s, i) => <i key={s} className={i <= step ? 'done' : ''} />)}</div>
      <form className="stack" noValidate id="setup" onSubmit={(e) => { e.preventDefault(); void next(); }}>
        {step === 0 && <IdentityFields {...fields} />}
        {step === 1 && <RulesFields {...fields} />}
        {step === 2 && <><RewardTemplates setDraft={setDraft} /><RewardsFields {...fields} /></>}
        {step === 3 && <ServicesFields {...fields} />}
        {problem && <p className="error" role="alert">{problem}</p>}
      </form>
      {last && (
        <>
          <p>Invitá a tus barberos. También podés hacerlo después, desde Mi local.</p>
          <InviteForm shop={shop} onInvited={() => {}} />
        </>
      )}
      <div className="actions" style={{ marginTop: 18 }}>
        {step > 0 && <button className="btn ghost" type="button" disabled={busy} onClick={() => setStep(step - 1)}>Atrás</button>}
        <button className="btn" form="setup" disabled={busy}>{last ? 'Terminar y ver la tarjeta' : 'Siguiente'}</button>
      </div>
    </section>
  );
}
