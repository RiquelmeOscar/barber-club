import { ERROR_MESSAGES, normalizePhone, type AppointmentResponse, type PublicAppointment } from '@barber/shared';
import { useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Calendar } from '../components/Calendar.tsx';
import { Chips } from '../components/Chips.tsx';
import { Icon } from '../components/Icon.tsx';
import { DemoBar } from '../components/DemoBar.tsx';
import { Empty, Failure, Field, Hero, Loading, Message, PageFailure } from '../components/ui.tsx';
import { Times } from '../components/Times.tsx';
import { api } from '../lib/backend.ts';
import { forgetPerson, forgetRequest, rememberedPhone, rememberPhone, rememberRequest } from '../lib/device.ts';
import { arrivalFocus } from '../lib/focus.ts';
import { addDays, chipDay, clock, dayIn, dayOf, freeMarks, longDay, money } from '../lib/format.ts';
import { useAction, useData } from '../lib/hooks.ts';
import type { PublicShop } from '../lib/types.ts';

const ANYONE = '';
/** How far ahead a customer can ask (RN-23). */
const DAYS_AHEAD = 30;

const REJECTED: Record<Exclude<AppointmentResponse['status'], 'ok' | 'verify'>, string> = {
  invalid_phone: ERROR_MESSAGES.INVALID_PHONE,
  invalid: 'Ese turno ya no se puede pedir. Recargá la página y elegí de nuevo.',
  rate_limited: 'Probaste muchas veces. Esperá un rato o llamá a la barbería.',
  not_registered: 'Ese teléfono no está en el club. Pedile a tu barbero que te anote, son diez segundos.',
  paused: 'La barbería está en pausa y no toma turnos por ahora.',
  limit: ERROR_MESSAGES.APPOINTMENT_LIMIT,
  slot_taken: ERROR_MESSAGES.SLOT_TAKEN,
};

function Sent({ appointment, shop }: { appointment: PublicAppointment; shop: PublicShop }) {
  return (
    <section className="panel stack">
      <h2 ref={arrivalFocus}>Pedido enviado</h2>
      <p>
        <b>{dayOf(appointment.starts_at, shop.timezone)} · {clock(appointment.starts_at, shop.timezone)}</b><br />
        {appointment.service}{appointment.staff && ` con ${appointment.staff}`}
      </p>
      <p className="note"><b>Todavía no está confirmado.</b> Falta que la barbería lo acepte. No mandamos mensajes: volvé a entrar desde este celular para ver la respuesta.</p>
      <Link className="btn big" to={`/b/${shop.slug}`}>Ver mis turnos</Link>
    </section>
  );
}

function BookingForm({ shop, onSent }: { shop: PublicShop; onSent: (a: PublicAppointment) => void }) {
  const { slug } = shop;
  const { busy, run } = useAction();
  const [service, setService] = useState(shop.services.length === 1 ? shop.services[0]!.id : undefined);
  const [staff, setStaff] = useState(shop.staff.length === 1 ? shop.staff[0]!.id : ANYONE);
  const [wanted, setWanted] = useState<string>();
  const [time, setTime] = useState<string>();
  const [phone, setPhone] = useState(() => rememberedPhone(slug));
  const [problem, setProblem] = useState('');
  const [verify, setVerify] = useState(false);
  const { data, error, reload } = useData(`free:${slug}:${service}:${staff}`, async () => (service ? api.availability(slug, service, staff || null) : { days: [] }));
  const days = data?.days ?? [];
  // The chosen day, or the first one with room.
  const day = days.find((d) => d.date === wanted) ?? days[0];
  const chosen = day?.times.find((t) => t === time);
  const today = dayIn(new Date().toISOString(), shop.timezone);

  const submit = async (token?: string) => {
    if (!service) return setProblem('Elegí el servicio.');
    if (!day || !chosen) return setProblem('Elegí un horario.');
    if (!normalizePhone(phone)) return setProblem(ERROR_MESSAGES.INVALID_PHONE);
    setProblem('');
    setVerify(false);
    const request = { phone, service, staff: staff || null, date: day.date, time: chosen };
    const res = await run(`ask:${JSON.stringify(request)}`, async (key) => {
      rememberRequest(slug, key);
      const answer = await api.requestAppointment(slug, request, key, token);
      if (answer.status !== 'ok') forgetRequest(slug, key);
      return answer;
    }, (e) => setProblem(e.userMessage));
    if (!res) return;
    if (res.status === 'ok') {
      rememberPhone(slug, phone);
      onSent(res.appointment);
    } else if (res.status === 'verify') setVerify(true);
    else {
      setProblem(REJECTED[res.status]);
      if (res.status === 'slot_taken') {
        setWanted(day.date);
        setTime(undefined);
        reload();
      }
    }
  };

  return (
    <form className="panel stack" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <h2 ref={arrivalFocus}>Pedir turno</h2>
      {shop.services.length > 1 && (
        <div>
          <span className="label">Servicio</span>
          <Chips label="Servicio" value={service} onChange={(s) => { setService(s); setProblem(''); }}
            options={shop.services.map((s) => ({ value: s.id!, text: <>{s.name}<span className="small">{s.duration_minutes} min · {money(s.price)}</span></> }))} />
        </div>
      )}
      {shop.staff.length > 1 && (
        <div>
          <span className="label">Con quién</span>
          <Chips label="Con quién" value={staff} onChange={setStaff} options={[{ value: ANYONE, text: 'Cualquiera' }, ...shop.staff.map((s) => ({ value: s.id, text: s.name }))]} />
        </div>
      )}
      {service && !data && (error ? <Failure error={error} retry={reload} /> : <Loading />)}
      {service && data && !day && <Empty title="No hay horarios libres" level={3}>{staff ? 'Probá con otra persona o llamá a la barbería.' : 'Llamá a la barbería para coordinar.'}</Empty>}
      {service && day && (
        <>
          <div>
            <Calendar first={today} last={addDays(today, DAYS_AHEAD)} today={today} value={day.date} marks={freeMarks(days)} onlyMarked onPick={setWanted}>
              <span className="muted small">Con punto: hay lugar</span>
            </Calendar>
          </div>
          <div className="stack">
            <h3 className="capital flush">{longDay(day.date)}</h3>
            <Times times={day.times} value={chosen} onChange={(t) => { setTime(t); setProblem(''); }} />
          </div>
          <Field label="Tu teléfono" hint="El que tenés anotado en el club.">
            {(p) => <input {...p} type="tel" autoComplete="tel" placeholder="Ej. 11 5555 1234" maxLength={40} value={phone} onChange={(e) => setPhone(e.target.value)} />}
          </Field>
        </>
      )}
      {problem && <p className="error" role="alert">{problem}</p>}
      {verify && (
        <div className="note stack" role="alert">
          <p>Confirmanos que sos una persona para seguir.</p>
          <div><button className="btn ghost" type="button" disabled={busy} onClick={() => void submit('local-human')}>Soy una persona</button></div>
        </div>
      )}
      <button className="btn big" disabled={busy || (!!service && !day)}>{day && chosen ? `Pedir ${chipDay(day.date)} · ${chosen}` : 'Pedir turno'}</button>
    </form>
  );
}

export default function Booking() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { data: shop, error, reload } = useData(`public:${slug}`, () => api.publicShop(slug));
  const [sent, setSent] = useState<PublicAppointment>();
  if (shop === undefined) return error ? <PageFailure error={error} retry={reload} /> : <main className="wrap"><Loading /></main>;
  if (shop === null) return <Message title="No encontramos esa barbería"><p>Revisá el link o volvé al <Link to="/">inicio</Link>.</p></Message>;
  const open = shop.status === 'active' && shop.staff.length > 0 && shop.services.length > 0;
  return (
    <div style={{ '--shop': shop.brand_color } as CSSProperties}>
      <DemoBar role="Cliente" place={shop.name} onExit={() => { forgetPerson(slug); void navigate('/'); }} />
      <Hero photo="chair" eyebrow={shop.tagline || 'Club de clientes'} title={shop.name} color={shop.brand_color} narrow />
      <main className="wrap">
        <Link className="back" to={`/b/${slug}`}><Icon name="back" />Mis puntos</Link>
        {sent ? <Sent appointment={sent} shop={shop} />
          : open ? <BookingForm shop={shop} onSent={setSent} />
          : <section className="panel"><Empty title="No hay turnos por acá">{shop.status === 'active' ? 'Esta barbería todavía no toma turnos desde la página.' : 'La barbería está en pausa por ahora.'}</Empty></section>}
      </main>
    </div>
  );
}
