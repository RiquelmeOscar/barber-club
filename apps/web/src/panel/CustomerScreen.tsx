import { customerNameSchema, ERROR_MESSAGES, formatPhone, normalizePhone, progress } from '@barber/shared';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Avatar, Icon, IconBox } from '../components/Icon.tsx';
import { useToast } from '../components/toast.ts';
import { ConfirmButton, Empty, Failure, Field, Loading, ReasonForm } from '../components/ui.tsx';
import { arrivalFocus } from '../lib/focus.ts';
import { api } from '../lib/backend.ts';
import { plural, shortDate, signed } from '../lib/format.ts';
import { useAction, useData } from '../lib/hooks.ts';
import type { Customer, Panel } from '../lib/types.ts';
import { sectionUrl } from './sections.ts';

type Action = ReturnType<typeof useAction>;

function SignUp({ shop, phone, action, onDone }: { shop: Panel; phone: string; action: Action; onDone: (c: Customer) => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [referrer, setReferrer] = useState('');
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [problem, setProblem] = useState('');

  const submit = async () => {
    const parsedName = customerNameSchema.safeParse(name);
    if (!parsedName.success) return setProblem(ERROR_MESSAGES.INVALID_NAME);
    const referrerPhone = referrer.trim() ? normalizePhone(referrer) : null;
    if (referrer.trim() && !referrerPhone) return setProblem(`Teléfono de quien lo invitó: ${ERROR_MESSAGES.INVALID_PHONE}`);
    if (!consent) return setProblem('Pedile permiso al cliente y marcá la casilla para poder anotarlo.');
    setProblem('');
    const data = { phone, name: parsedName.data, consent, marketing, referrer: referrerPhone };
    const res = await action.run(`register:${JSON.stringify(data)}`, (key) => api.register(shop.id, data, key), (e) => setProblem(e.userMessage));
    if (!res) return;
    const who = res.customer.first_name;
    if (res.referrer === 'not_found') toast(`${who} ya está en el club. No encontramos a quien lo invitó.`, 'error');
    else if (res.referrer === 'self') toast(`${who} ya está en el club. No puede invitarse a sí mismo.`, 'error');
    else toast(`${who} ya está en el club`);
    onDone(res.customer);
  };

  return (
    <form className="panel stack" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <h2>{formatPhone(phone)} no está en el club</h2>
      <div className="grid2">
        <Field label="Nombre">{(p) => <input {...p} autoFocus required maxLength={40} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        {shop.pts_per_referral > 0 && (
          <Field label="¿Quién lo invitó? (teléfono, opcional)">
            {(p) => <input {...p} type="tel" maxLength={40} autoComplete="off" value={referrer} onChange={(e) => setReferrer(e.target.value)} />}
          </Field>
        )}
      </div>
      <div>
        <label className="check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>El cliente acepta que {shop.name} guarde su nombre y teléfono para el club de puntos</span></label>
        <label className="check"><input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
          <span>También acepta recibir novedades (opcional)</span></label>
      </div>
      {problem && <p className="error" role="alert">{problem}</p>}
      <button className="btn big" disabled={action.busy}>Anotar en el club{shop.pts_welcome > 0 && ` · +${shop.pts_welcome} pts`}</button>
    </form>
  );
}

function OwnerTools({ shop, customer, action, onChange, onGone }: { shop: Panel; customer: Customer; action: Action; onChange: (c: Customer) => void; onGone: () => void }) {
  const toast = useToast();
  const [points, setPoints] = useState('');
  const [note, setNote] = useState('');
  const adjust = async () => {
    const delta = Number(points);
    if (!Number.isInteger(delta) || delta === 0) return toast('Escribí cuántos puntos sumar o restar, sin decimales.', 'error');
    const res = await action.run(`adjust:${customer.id}:${delta}:${note}`, (key) => api.adjust(shop.id, customer.id, delta, note, key));
    if (!res) return;
    toast(`Ajuste aplicado: ${signed(res.points)} pts`);
    setPoints('');
    setNote('');
    onChange(res.customer);
  };
  const forget = async () => {
    if (await action.run(`anonymize:${customer.id}`, async () => (await api.anonymize(shop.id, customer.id), true))) {
      toast('Se borraron el nombre y el teléfono');
      onGone();
    }
  };
  return (
    <details className="panel">
      <summary>Opciones del dueño</summary>
      <form className="row" noValidate onSubmit={(e) => { e.preventDefault(); void adjust(); }}>
        <div className="points-field">
          <Field label="Ajustar puntos">{(p) => <input {...p} inputMode="text" maxLength={5} placeholder="5 o -5" autoComplete="off" value={points} onChange={(e) => setPoints(e.target.value)} />}</Field>
        </div>
        <Field label="Motivo" className="grow">{(p) => <input {...p} maxLength={120} autoComplete="off" value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
        <button className="btn ghost" disabled={action.busy}>Aplicar</button>
      </form>
      <h3>Baja del club</h3>
      <p className="small muted">Borra el nombre y el teléfono para siempre. Los puntos que tenga se pierden.</p>
      <ConfirmButton danger disabled={action.busy} confirmText="Sí, borrar sus datos" onConfirm={() => void forget()}>Dar de baja al cliente</ConfirmButton>
    </details>
  );
}

/** A tap on a button that has just replaced another one is the end of a double tap. */
const DOUBLE_TAP_MS = 600;

type Step = { name: 'ready' | 'done' | 'forcing' } | { name: 'blocked'; why: string };

function CustomerCard({ shop, customer, action, onChange }: { shop: Panel; customer: Customer; action: Action; onChange: (c: Customer) => void }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>({ name: 'ready' });
  const changedAt = useRef(0);
  // The balance this card opened with: any other value came from an action here, and is highlighted.
  const [openedWith] = useState(customer.balance);
  const fresh = customer.balance !== openedWith;
  const goal = progress(customer.balance, shop.rewards);
  const active = shop.status === 'active';
  const cashier = sectionUrl(shop.slug, 'cashier');
  const afterDoubleTap = (then: () => void) => {
    if (performance.now() - changedAt.current > DOUBLE_TAP_MS) then();
  };

  const visit = async (forceNote?: string) => {
    const res = await action.run(
      `visit:${customer.id}:${forceNote ?? ''}`,
      (key) => api.addVisit(shop.id, customer.id, key, forceNote),
      (error) => {
        changedAt.current = performance.now();
        if (error.code === 'COOLDOWN') setStep({ name: 'blocked', why: error.userMessage });
        else toast(error.userMessage, 'error');
      },
    );
    if (!res) return;
    changedAt.current = performance.now();
    setStep({ name: 'done' });
    toast(res.points ? `+${res.points} pts para ${res.customer.first_name}` : `Corte registrado para ${res.customer.first_name}`);
    onChange(res.customer);
  };
  const redeem = async (reward: string, name: string) => {
    const res = await action.run(`redeem:${customer.id}:${reward}`, (key) => api.redeem(shop.id, customer.id, reward, key));
    if (!res) return;
    toast(`Canjeado: ${name}`);
    onChange(res.customer);
  };
  const next = (
    <button className="btn big" type="button" onClick={() => afterDoubleTap(() => void navigate(cashier))}>Atender a otro</button>
  );

  return (
    <>
      <section className="panel cust-top">
        <div className="cardrow">
          <Avatar name={customer.first_name} big />
          <div>
          <h2 className="name" ref={arrivalFocus}>{customer.first_name}</h2>
          <div className="muted">{formatPhone(customer.phone)} · {plural(customer.visits, 'visita', 'visitas')}</div>
          {customer.last_visit_at && <div className="muted small">Última: {shortDate(customer.last_visit_at, shop.timezone)}</div>}
          </div>
        </div>
        <div className="pts"><span key={customer.balance} className={fresh ? 'fresh' : undefined}>{customer.balance}</span> pts</div>
        {goal && (
          <>
            {/* The sentence below says the same: the bar is only for the eye. */}
            <div className="bar" aria-hidden="true"><i style={{ width: `${goal.percent}%` }} /></div>
            <p className="muted small">
              {goal.next ? <>Le {goal.next.missing === 1 ? 'falta' : 'faltan'} {plural(goal.next.missing, 'punto', 'puntos')} para {goal.next.name}</> : 'Ya puede canjear cualquier premio'}
            </p>
          </>
        )}
      </section>

      {step.name === 'forcing' ? (
        // In the page, not in the fixed bar: the keyboard would cover it.
        <div className="note">
          <ReasonForm label="¿Por qué lo sumás igual?" submit="Sumar corte" busy={action.busy} onSubmit={(why) => void visit(why)} onCancel={() => setStep({ name: 'ready' })} />
        </div>
      ) : (
        <div className="actionbar">
          {step.name === 'ready' && (
            <button className="btn big" type="button" disabled={action.busy || !active} onClick={() => void visit()}>
              <Icon name="cut" />
              Corte realizado{shop.pts_per_visit > 0 && ` · +${shop.pts_per_visit} pts`}
            </button>
          )}
          {step.name === 'done' && (
            <>
              <p><b>Corte registrado.</b> {customer.first_name} tiene {plural(customer.balance, 'punto', 'puntos')}.</p>
              {next}
            </>
          )}
          {step.name === 'blocked' && (
            <>
              <p role="alert">{step.why}</p>
              {next}
              {shop.role === 'owner' && (
                <button className="btn ghost" type="button" onClick={() => afterDoubleTap(() => setStep({ name: 'forcing' }))}>Sumar igual</button>
              )}
            </>
          )}
        </div>
      )}

      {shop.rewards.length > 0 && (
        <section className="sec">
          <h3>Canjear premio</h3>
          <ul className="list panel">
            {shop.rewards.map((r) => (
              <li key={r.id}>
                <IconBox name="gift" />
                <div className="grow"><b>{r.name}</b><div className="muted small">{r.cost} pts{r.description && ` · ${r.description}`}</div></div>
                {customer.balance >= r.cost
                  ? <ConfirmButton label={r.name} disabled={action.busy || !active} onConfirm={() => void redeem(r.id!, r.name)}>Canjear</ConfirmButton>
                  : <span className="tag num">Faltan {r.cost - customer.balance}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {shop.role === 'owner' && (
        <OwnerTools shop={shop} customer={customer} action={action} onChange={onChange} onGone={() => void navigate(cashier, { replace: true })} />
      )}
    </>
  );
}

/** The person behind a phone: their card, or the sign-up form if they are not in the club. */
export function CustomerScreen({ shop, phone, onChange }: { shop: Panel; phone: string; onChange: () => void }) {
  const { data, error, reload } = useData(`customer:${shop.id}:${phone}`, async () => ({ customer: await api.findCustomer(shop.id, phone) }));
  const [latest, setLatest] = useState<Customer | null>(null);
  const action = useAction();
  const change = (c: Customer) => {
    setLatest(c);
    onChange();
  };
  if (!data) return error ? <Failure error={error} retry={reload} /> : <Loading />;
  const customer = latest ?? data.customer;
  if (customer) return <CustomerCard shop={shop} customer={customer} action={action} onChange={change} />;
  return shop.status === 'active'
    ? <SignUp shop={shop} phone={phone} action={action} onDone={change} />
    : <Empty title="No está en el club">Cuando la barbería se reactive lo vas a poder anotar.</Empty>;
}
