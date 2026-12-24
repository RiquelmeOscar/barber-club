import { ERROR_MESSAGES, formatPhone } from '@barber/shared';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Chips } from '../components/Chips.tsx';
import { Avatar, Chevron } from '../components/Icon.tsx';
import { useToast } from '../components/toast.ts';
import { Empty, Failure, Field, Loading } from '../components/ui.tsx';
import { api } from '../lib/backend.ts';
import { arrivalFocus } from '../lib/focus.ts';
import { addDays, longDay, plural } from '../lib/format.ts';
import { useAction, useData } from '../lib/hooks.ts';
import type { Agenda, Customer, Panel } from '../lib/types.ts';
import { readSearch } from './search.ts';
import { sectionUrl } from './sections.ts';

const TYPING_MS = 200;
const SHOWN = 5;

function PickCustomer({ shop, onPick }: { shop: Panel; onPick: (c: Customer) => void }) {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQuery(readSearch(text).query), TYPING_MS);
    return () => clearTimeout(timer);
  }, [text]);
  const { data, error, previous, reload } = useData(`customers:${shop.id}:${query}`, () => api.customers(shop.id, query));
  const customers = data ?? previous;
  return (
    <div>
      <Field label="Cliente">
        {(p) => <input {...p} type="search" maxLength={40} placeholder="Nombre o teléfono" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />}
      </Field>
      {!customers && (error ? <Failure error={error} retry={reload} /> : <Loading />)}
      <ul className="menu mt-2">
        {customers?.slice(0, SHOWN).map((c) => (
          <li key={c.id}><button type="button" onClick={() => onPick(c)}><Avatar name={c.first_name} /><span className="grow"><b>{c.first_name}</b><span className="muted small block">{formatPhone(c.phone)}</span></span><Chevron /></button></li>
        ))}
      </ul>
      {data?.length === 0 && <p className="mt-2">No está en el club. <Link to={sectionUrl(shop.slug, 'cashier')}>Anotalo primero en Caja</Link>.</p>}
      {(customers?.length ?? 0) > SHOWN && <p className="muted small">Escribí el nombre para encontrar a los demás.</p>}
    </div>
  );
}

function BookingForm({ shop, agenda, startDate }: { shop: Panel; agenda: Agenda; startDate: string }) {
  const toast = useToast();
  const navigate = useNavigate();
  const { busy, run } = useAction();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [service, setService] = useState(shop.services[0]!.id!);
  const [staff, setStaff] = useState((agenda.staff.find((s) => s.has_hours) ?? agenda.staff[0])!.id);
  const [date, setDate] = useState(startDate);
  const [time, setTime] = useState('');
  const [problem, setProblem] = useState('');
  const [outside, setOutside] = useState(false);
  const free = useData(`free:${service}:${staff}:${date}`, () => api.availability(shop.slug, service, staff, date, 1));
  const times = free.data?.days.find((d) => d.date === date)?.times ?? [];
  // Whatever changes, "Anotar igual" was for something else.
  const edit = (change: () => void) => {
    change();
    setProblem('');
    setOutside(false);
  };

  const submit = async () => {
    if (!customer) return setProblem('Elegí al cliente.');
    if (!date || !time) return setProblem('Elegí el día y la hora.');
    setProblem('');
    const data = { customer: customer.id, service, staff, date, time, outsideHours: outside };
    const done = await run(`book:${JSON.stringify(data)}`, (key) => api.book(shop.id, data, key), (error) => {
      if (error.code === 'OUTSIDE_HOURS') setOutside(true);
      if (error.code === 'SLOT_TAKEN') free.reload();
      setProblem(error.code === 'OUTSIDE_HOURS' ? `${ERROR_MESSAGES.OUTSIDE_HOURS} ¿Lo anotás igual?` : error.userMessage);
    });
    if (!done) return;
    toast(`Turno anotado para ${customer.first_name}`);
    void navigate(sectionUrl(shop.slug, 'appointments'), { state: { date }, replace: true });
  };

  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <h2 ref={arrivalFocus}>Anotar turno</h2>
      {customer ? (
        <div className="row">
          <div className="grow"><span className="label">Cliente</span><b>{customer.first_name}</b><div className="muted small">{formatPhone(customer.phone)}</div></div>
          <button className="btn ghost" type="button" onClick={() => edit(() => setCustomer(null))}>Cambiar cliente</button>
        </div>
      ) : <PickCustomer shop={shop} onPick={(c) => edit(() => setCustomer(c))} />}
      <div className="grid2">
        <Field label="Servicio">
          {(p) => <select {...p} value={service} onChange={(e) => edit(() => setService(e.target.value))}>{shop.services.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.duration_minutes} min</option>)}</select>}
        </Field>
        <Field label="Con quién">
          {(p) => <select {...p} value={staff} onChange={(e) => edit(() => setStaff(e.target.value))}>{agenda.staff.map((s) => <option key={s.id} value={s.id}>{s.name}{!s.has_hours && ' (sin horarios)'}</option>)}</select>}
        </Field>
        <Field label="Día" hint={date && <span className="capital block">{longDay(date)}</span>}>
          {(p) => <input {...p} type="date" min={agenda.today} value={date} onChange={(e) => edit(() => setDate(e.target.value))} />}
        </Field>
        <Field label="Hora" hint="Tocá una libre o escribí otra, de a 5 minutos.">
          {(p) => <input {...p} type="time" step={300} value={time} onChange={(e) => edit(() => setTime(e.target.value))} />}
        </Field>
      </div>
      {!free.data && (free.error ? <Failure error={free.error} retry={free.reload} /> : <Loading />)}
      {times.length > 0 && <Chips label="Horarios libres" value={time} onChange={(t) => edit(() => setTime(t))} options={times.map((t) => ({ value: t, text: t }))} />}
      {free.data && times.length === 0 && <p className="muted">No quedan horarios libres para ofrecer ese día.</p>}
      <div className="actionbar">
        {problem && <p className="error" role="alert">{problem}</p>}
        <button className="btn big" disabled={busy}>{outside ? 'Anotar igual' : 'Anotar turno'}</button>
      </div>
    </form>
  );
}

/** The team and today's date in the shop, for the two forms. */
function useForm(shop: Panel) {
  const { state } = useLocation();
  const { data, error, reload } = useData(`agenda:${shop.id}:form`, () => api.agenda(shop.id));
  const wanted = (state as { date?: string } | null)?.date;
  const start = data && (wanted && wanted > data.today ? wanted : data.today);
  return { data, start, waiting: error ? <Failure error={error} retry={reload} /> : <Loading /> };
}

export function BookingScreen({ shop }: { shop: Panel }) {
  const { data, start, waiting } = useForm(shop);
  if (shop.status !== 'active') return <Empty title="La barbería está en pausa">Cuando se reactive vas a poder anotar turnos.</Empty>;
  if (shop.services.length === 0) return <Empty title="Faltan los servicios"><Link to={sectionUrl(shop.slug, 'prices')}>Cargá al menos uno</Link> para anotar turnos.</Empty>;
  return data && start ? <BookingForm shop={shop} agenda={data} startDate={start} /> : waiting;
}

const WHOLE_SHOP = '';

function BlockForm({ shop, agenda, startDate }: { shop: Panel; agenda: Agenda; startDate: string }) {
  const toast = useToast();
  const navigate = useNavigate();
  const { busy, run } = useAction();
  const [staff, setStaff] = useState(WHOLE_SHOP);
  const [wholeDay, setWholeDay] = useState(true);
  const [from, setFrom] = useState(startDate);
  const [to, setTo] = useState(startDate);
  const [opens, setOpens] = useState('13:00');
  const [closes, setCloses] = useState('14:00');
  const [problem, setProblem] = useState('');

  const submit = async () => {
    if (!from || !to || (!wholeDay && (!opens || !closes))) return setProblem('Completá desde cuándo y hasta cuándo.');
    const starts = wholeDay ? `${from} 00:00` : `${from} ${opens}`;
    const ends = wholeDay ? `${addDays(to, 1)} 00:00` : `${to} ${closes}`;
    if (ends <= starts) return setProblem('El final tiene que ser después del comienzo.');
    if (ends > `${addDays(from, 60)} ${starts.slice(11)}`) return setProblem('Un bloqueo puede durar hasta 60 días.');
    setProblem('');
    const res = await run(`block:${staff}:${starts}:${ends}`, (key) => api.block(shop.id, staff || null, starts, ends, key), (e) => setProblem(e.userMessage));
    if (!res) return;
    if (res.appointments > 0) toast(`Horario bloqueado. Hay ${plural(res.appointments, 'turno', 'turnos')} ahí: si no se van a atender, cancelalos.`, 'error');
    else toast('Horario bloqueado');
    void navigate(sectionUrl(shop.slug, 'appointments'), { state: { date: from }, replace: true });
  };

  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <h2 ref={arrivalFocus}>Bloquear horario</h2>
      <p>Nadie va a poder pedir turno en ese horario. Los turnos que ya estén se mantienen.</p>
      <Field label="De quién">
        {(p) => <select {...p} value={staff} onChange={(e) => setStaff(e.target.value)}><option value={WHOLE_SHOP}>Todo el local</option>{agenda.staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>}
      </Field>
      <label className="check"><input type="checkbox" checked={wholeDay} onChange={(e) => setWholeDay(e.target.checked)} /><span>Todo el día</span></label>
      <div className="grid2">
        <Field label="Desde el día">{(p) => <input {...p} type="date" min={agenda.today} value={from} onChange={(e) => { setFrom(e.target.value); if (e.target.value > to) setTo(e.target.value); }} />}</Field>
        {!wholeDay && <Field label="Desde la hora">{(p) => <input {...p} type="time" step={300} value={opens} onChange={(e) => setOpens(e.target.value)} />}</Field>}
        <Field label="Hasta el día">{(p) => <input {...p} type="date" min={from} value={to} onChange={(e) => setTo(e.target.value)} />}</Field>
        {!wholeDay && <Field label="Hasta la hora">{(p) => <input {...p} type="time" step={300} value={closes} onChange={(e) => setCloses(e.target.value)} />}</Field>}
      </div>
      <div className="actionbar">
        {problem && <p className="error" role="alert">{problem}</p>}
        <button className="btn big" disabled={busy}>Bloquear</button>
      </div>
    </form>
  );
}

export function BlockScreen({ shop }: { shop: Panel }) {
  const { data, start, waiting } = useForm(shop);
  return data && start ? <BlockForm shop={shop} agenda={data} startDate={start} /> : waiting;
}
