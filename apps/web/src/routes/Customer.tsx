import { ERROR_MESSAGES, normalizePhone, progress, type LookupResponse } from '@barber/shared';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { DemoBar } from '../components/DemoBar.tsx';
import { Field, Hero, Loading, Message, PageFailure } from '../components/ui.tsx';
import { api, toAppError } from '../lib/backend.ts';
import { forgetPerson, forgetRequest, rememberedPhone, rememberPhone, requests } from '../lib/device.ts';
import { clock, dayOf, EVENT_LABEL, money, shortDate, signed } from '../lib/format.ts';
import { useData } from '../lib/hooks.ts';
import type { PublicShop } from '../lib/types.ts';

type Found = Extract<LookupResponse, { found: true }>;
type State =
  | { step: 'idle' }
  // auto: the lookup of the phone remembered on this device, before the person touches anything.
  | { step: 'loading'; auto?: boolean }
  | { step: 'message'; text: string }
  | { step: 'verify' }
  | { step: 'missing' }
  | { step: 'found'; data: Found };

const REJECTED: Record<'verify' | 'invalid_phone' | 'rate_limited', State> = {
  verify: { step: 'verify' },
  invalid_phone: { step: 'message', text: ERROR_MESSAGES.INVALID_PHONE },
  rate_limited: { step: 'message', text: 'Probaste muchas veces. Esperá un minuto y volvé a intentar.' },
};

const STATE = {
  pending: { label: 'Esperando respuesta', tone: 'warn' },
  confirmed: { label: 'Confirmado', tone: 'ok' },
  rejected: { label: 'No se pudo', tone: '' },
  cancelled: { label: 'Cancelado', tone: '' },
  expired: { label: 'Venció', tone: '' },
} as const;
const HOUR = 3_600_000;

/** What was asked from this device, and the way to ask for more. */
function Appointments({ shop }: { shop: PublicShop }) {
  const { data } = useData(`appointments:${shop.slug}`, async () => {
    const all = await Promise.all(requests(shop.slug).map(async (key) => ({ key, appointment: await api.appointmentStatus(shop.slug, key) })));
    return all.flatMap(({ key, appointment }) => {
      // Over, or it never reached the shop.
      if (appointment && Date.parse(appointment.starts_at) > Date.now() - 3 * HOUR) return [{ key, ...appointment }];
      forgetRequest(shop.slug, key);
      return [];
    }).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  }, 15_000);
  const open = shop.status === 'active' && shop.staff.length > 0 && shop.services.length > 0;
  if (!open && !data?.length) return null;
  return (
    <section className="panel">
      <h2>Turnos</h2>
      {!!data?.length && (
        <>
          <ul className="list" aria-label="Tus turnos">
            {data.map((a) => (
              <li key={a.key}>
                <div><b>{dayOf(a.starts_at, shop.timezone)} · {clock(a.starts_at, shop.timezone)}</b><div className="muted small">{a.service}{a.staff && ` con ${a.staff}`}</div></div>
                <span className={`tag ${STATE[a.state].tone}`}>{STATE[a.state].label}</span>
              </li>
            ))}
          </ul>
          <p className="small muted mt-2">Si no podés ir, avisá en el local.</p>
        </>
      )}
      {open && <Link className="btn ghost big mt-2" to={`/b/${shop.slug}/turno`}>Pedir turno</Link>}
    </section>
  );
}

/** Points first: the balance, how far the next reward is and the rewards, before anything else. */
function Result({ data, shop, onChangePhone }: { data: Found; shop: PublicShop; onChangePhone: () => void }) {
  const goal = progress(data.points, data.rewards);
  return (
    <>
      <section className="panel" aria-labelledby="points-title">
        <h2 className="sr-only" id="points-title">Tus puntos</h2>
        {data.paused && <p className="note">El club está en pausa por ahora. Tus puntos siguen guardados.</p>}
        <div className="muted">Hola, {data.first_name}</div>
        <div className="bigpts"><span>{data.points}</span><small>{data.points === 1 ? 'punto' : 'puntos'}</small></div>
        {goal && (
          <>
            <div className="bar" role="progressbar" aria-label="Avance hacia el próximo premio" aria-valuenow={goal.percent} aria-valuemin={0} aria-valuemax={100}>
              <i style={{ width: `${goal.percent}%` }} />
            </div>
            <p className="small muted">
              {goal.next ? (
                <>Te {goal.next.missing === 1 ? 'falta' : 'faltan'} <b className="num">{goal.next.missing}</b> {goal.next.missing === 1 ? 'punto' : 'puntos'} para <b>{goal.next.name}</b></>
              ) : 'Ya podés canjear cualquier premio'}
            </p>
            <h3>Premios</h3>
            <ul className="list">
              {data.rewards.map((r) => (
                <li key={`${r.name}-${r.cost}`}>
                  <div><b>{r.name}</b><div className="muted small">{r.cost} puntos{r.description && ` · ${r.description}`}</div></div>
                  {data.points >= r.cost ? <span className="tag ok">Disponible</span> : <span className="tag num">Faltan {r.cost - data.points}</span>}
                </li>
              ))}
            </ul>
            <p className="small muted mt-2">Para canjear, mostrá esta pantalla en la caja.</p>
          </>
        )}
        <button className="linkbtn small" type="button" onClick={onChangePhone}>¿No sos {data.first_name}? Cambiar teléfono</button>
      </section>
        <Appointments shop={shop} />
        {data.recent.length > 0 && (
          <section className="panel">
            <h2>Últimos movimientos</h2>
            <ul className="list">
              {data.recent.map((e, i) => (
                <li key={i}>
                  <div>{e.type === 'referral' ? 'Trajiste a un amigo' : EVENT_LABEL[e.type]}{e.reward && `: ${e.reward}`}<div className="muted small">{shortDate(e.at, shop.timezone)}</div></div>
                  <b className={`num ${e.points > 0 ? 'pos' : 'neg'}`}>{signed(e.points)}</b>
                </li>
              ))}
            </ul>
          </section>
        )}
    </>
  );
}

function ShopPage({ shop }: { shop: PublicShop }) {
  const { slug } = shop;
  const navigate = useNavigate();
  const [phone, setPhone] = useState(() => rememberedPhone(slug));
  const [state, setState] = useState<State>(() => (phone ? { step: 'loading', auto: true } : { step: 'idle' }));
  const phoneField = useRef<HTMLInputElement>(null);
  const [changes, setChanges] = useState(0);
  useEffect(() => {
    if (changes) phoneField.current?.focus();
  }, [changes]);
  const request = useRef(0);

  const ask = useCallback(
    async (value: string, verificationToken?: string) => {
      const current = ++request.current;
      let next: State;
      try {
        const res = await api.lookup(slug, value, verificationToken);
        if (!('found' in res)) next = REJECTED[res.status];
        else if (!res.found) next = { step: 'missing' };
        else {
          next = { step: 'found', data: res };
          rememberPhone(slug, value);
        }
      } catch (error) {
        next = { step: 'message', text: toAppError(error).userMessage };
      }
      if (current === request.current) setState(next);
    },
    [slug],
  );

  // Second visit from the same device: look the points up right away (once, lookups are limited).
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const saved = rememberedPhone(slug);
    if (saved) void ask(saved);
  }, [ask, slug]);

  const submit = (token?: string) => {
    if (!normalizePhone(phone)) {
      setState({ step: 'message', text: ERROR_MESSAGES.INVALID_PHONE });
      return;
    }
    setState({ step: 'loading' });
    void ask(phone, token);
  };
  const changePhone = () => {
    forgetPerson(slug);
    setPhone('');
    setState({ step: 'idle' });
    setChanges((n) => n + 1);
  };
  const found = state.step === 'found';
  // Whoever comes back skips the form: it only shows when there is no balance to show.
  const showForm = !found && !(state.step === 'loading' && state.auto);
  const rules = [
    { label: 'Cada corte', points: shop.pts_per_visit },
    { label: 'Cada amigo que traés', hint: 'Que diga tu número cuando se anote. Sumás cuando se corta por primera vez.', points: shop.pts_per_referral },
    { label: 'Al anotarte', points: shop.pts_welcome },
  ].filter((r) => r.points > 0);

  return (
    <div style={{ '--shop': shop.brand_color } as CSSProperties}>
      <Hero eyebrow={shop.tagline || 'Club de clientes'} title={shop.name} color={shop.brand_color} narrow />
      {/* The customer has no account: leaving forgets the phone, so the next tester starts clean. */}
      <DemoBar role="Cliente" place={shop.name} onExit={() => { forgetPerson(slug); void navigate('/'); }} />
      <main className="wrap">
        {state.step === 'loading' && state.auto && <p className="muted" role="status">Buscando tus puntos…</p>}
        {found && <Result data={state.data} shop={shop} onChangePhone={changePhone} />}
        {showForm && (
          <section className="panel">
            <h2>Mis puntos</h2>
            <form className="row" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
              <Field label="Tu teléfono" className="grow">
                {(p) => <input {...p} ref={phoneField} type="tel" autoComplete="tel" placeholder="Ej. 11 5555 1234" maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} />}
              </Field>
              <button className="btn" disabled={state.step === 'loading'}>Ver mis puntos</button>
            </form>
            <div role="status">
              {state.step === 'loading' && <p className="muted mt-2">Buscando tus puntos…</p>}
              {state.step === 'message' && <p className="error">{state.text}</p>}
            </div>
            {state.step === 'verify' && (
              <div className="note stack mt-3">
                <p>Probaste con varios números. Confirmanos que sos una persona para seguir.</p>
                <div><button className="btn" type="button" onClick={() => submit('local-human')}>Soy una persona</button></div>
              </div>
            )}
          </section>
        )}

        {state.step === 'missing' && (
          <section className="panel" role="status">
            <h2>Todavía no estás en el club</h2>
            <p>Pedile a tu barbero que te anote, son diez segundos.</p>
          </section>
        )}
        {shop.status === 'paused' && !found && (
          <p className="note">El club está en pausa por ahora. Tus puntos siguen guardados.</p>
        )}

        {showForm && <Appointments shop={shop} />}
        {rules.length > 0 && (
          <section className="panel">
            <h2>Cómo sumás puntos</h2>
            <ul className="list">
              {rules.map((r) => (
                <li key={r.label}><div><b>{r.label}</b>{r.hint && <div className="muted small">{r.hint}</div>}</div><b className="num pos">+{r.points}</b></li>
              ))}
            </ul>
          </section>
        )}
        {shop.services.length > 0 && (
          <section className="panel">
            <h2>Precios</h2>
            <ul className="list">
              {shop.services.map((s) => <li key={`${s.name}-${s.price}`}><span>{s.name}</span><b className="num shrink">{money(s.price)}</b></li>)}
            </ul>
          </section>
        )}
        <p className="small"><Link to="/privacidad">Qué datos guardamos y cómo pedir la baja</Link></p>
      </main>
    </div>
  );
}

export default function Customer() {
  const { slug = '' } = useParams();
  const { data: shop, error, reload } = useData(`public:${slug}`, () => api.publicShop(slug));
  if (shop) return <ShopPage key={slug} shop={shop} />;
  if (error) return <PageFailure error={error} retry={reload} />;
  if (shop === null) {
    return <Message title="No encontramos esa barbería"><p>Revisá el link o volvé al <Link to="/">inicio</Link>.</p></Message>;
  }
  return <main className="wrap"><Loading /></main>;
}
