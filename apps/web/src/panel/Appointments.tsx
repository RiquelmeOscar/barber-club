import { formatPhone } from '@barber/shared';
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Calendar } from '../components/Calendar.tsx';
import { DateBox } from '../components/DateBox.tsx';
import { Avatar, Icon } from '../components/Icon.tsx';
import { useToast } from '../components/toast.ts';
import { ConfirmButton, Empty, Failure, Loading } from '../components/ui.tsx';
import { agendaDays, blockDays, dayMarks, type AgendaDay } from '../lib/agenda.ts';
import { api } from '../lib/backend.ts';
import { arrivalFocus } from '../lib/focus.ts';
import { addDays, clock, dayIn, dayOf, daysBetween, longDay, plural, shortDay } from '../lib/format.ts';
import { useAction, useData } from '../lib/hooks.ts';
import type { Agenda, AgendaBlock, AgendaItem, Panel } from '../lib/types.ts';
import { sectionUrl } from './sections.ts';

/** After answering one request the next takes its place: the end of a double tap must not answer it too. */
const DOUBLE_TAP_MS = 600;
const EVERYONE = 'all';
/** Appointments can be booked up to a year ahead, and looked at up to a year back. */
const YEAR = 366;
const PAST_DAYS = 364;
/** Looking at days already gone brings a few more, not to ask again at every week. */
const LOOK_BACK_DAYS = 28;

type Act = (attempt: string, done: string, action: (key: string) => Promise<unknown>) => Promise<void>;

function Row({ time, title, detail, tag, off, children }: { time: string; title: string; detail: string; tag?: string; off?: boolean; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const content = (
    <>
      <b className="num">{time}</b>
      <span className="slot-card">
        {!off && <Avatar name={title} />}
        <span className="grow"><b>{title}</b><span className="muted small block">{detail}</span></span>
        {tag && <span className="tag warn">{tag}</span>}
      </span>
    </>
  );
  const look = `slot ${off ? 'off' : ''}`;
  return (
    <li>
      {children ? <button type="button" className={look} aria-expanded={open} onClick={() => setOpen(!open)}>{content}</button> : <div className={look}>{content}</div>}
      {open && <div className="actions">{children}</div>}
    </li>
  );
}

/** Writes to the agenda, one at a time and never two with one double tap. Succeeds or not, what is on screen is refreshed. */
function useAnswers(onDone: () => void) {
  const toast = useToast();
  const { busy, run } = useAction();
  const answeredAt = useRef(-DOUBLE_TAP_MS);
  const act: Act = async (attempt, done, action) => {
    if (performance.now() - answeredAt.current < DOUBLE_TAP_MS) return;
    const ok = await run(attempt, async (key) => (await action(key), true));
    answeredAt.current = performance.now();
    if (ok) toast(done);
    onDone();
  };
  return { busy, act };
}

function Request({ a, shop, busy, act }: { a: AgendaItem; shop: Panel; busy: boolean; act: Act }) {
  const who = a.customer.first_name ?? '';
  return (
    <li className="panel">
      <div className="cardrow">
        <DateBox iso={a.starts_at} timeZone={shop.timezone} />
        <div className="grow">
          <b>{who}</b>
          <div>{dayOf(a.starts_at, shop.timezone)} · {clock(a.starts_at, shop.timezone)}</div>
          <div className="muted small">{a.service} · {a.staff ?? 'Ex integrante'}</div>
        </div>
      </div>
      <div className="actions half">
        <ConfirmButton danger label={who} disabled={busy} confirmText="Sí, rechazar" onConfirm={() => void act(`reject:${a.id}`, 'Pedido rechazado', (key) => api.decide(shop.id, a.id, false, key))}>Rechazar</ConfirmButton>
        {/* Somebody who left the team cannot take it: the request can only be rejected. */}
        {a.staff && <button className="btn" type="button" aria-label={`Aceptar: ${who}`} disabled={busy || shop.status !== 'active'} onClick={() => void act(`accept:${a.id}`, `Turno confirmado para ${who}`, (key) => api.decide(shop.id, a.id, true, key))}>Aceptar</button>}
      </div>
    </li>
  );
}

/** What happens in one day: appointments and blocks, by time. */
function DayRows({ day, agenda, shop, busy, act, onLeave }: {
  day: AgendaDay; agenda: Agenda; shop: Panel; busy: boolean; act: Act; onLeave: () => void;
}) {
  const owner = shop.role === 'owner';
  const time = (iso: string) => clock(iso, shop.timezone);
  const blockTime = (b: AgendaBlock) => {
    const { last, wholeFrom, wholeTo } = blockDays(b, shop.timezone);
    const whole = wholeFrom <= day.from && wholeTo === last;
    if (whole) return { at: '', until: last === day.from ? 'Todo el día' : `Hasta el ${shortDay(last)} inclusive` };
    return { at: dayIn(b.starts_at, shop.timezone) === day.from ? time(b.starts_at) : '', until: `Hasta ${dayOf(b.ends_at, shop.timezone)}, ${time(b.ends_at)}` };
  };
  const entries = [
    ...day.appointments.map((a) => ({
      at: a.starts_at, id: a.id,
      row: (
        <Row time={time(a.starts_at)} title={a.customer.first_name ?? 'Cliente dado de baja'} detail={`${a.service} · ${a.staff ?? 'Ex integrante'} · hasta ${time(a.ends_at)}`} tag={a.state === 'pending' ? 'Por aceptar' : undefined}>
          {a.customer.phone && <Link className="btn ghost" to={sectionUrl(shop.slug, 'customer')} state={{ phone: a.customer.phone }} onClick={onLeave}>Ir a la ficha</Link>}
          {a.customer.phone && <span className="muted small">{formatPhone(a.customer.phone)}</span>}
          {owner && a.state === 'confirmed' && !a.over && (
            <ConfirmButton danger disabled={busy} confirmText="Sí, cancelar" onConfirm={() => void act(`cancel:${a.id}`, 'Turno cancelado', (key) => api.cancelAppointment(shop.id, a.id, key))}>Cancelar turno</ConfirmButton>
          )}
        </Row>
      ),
    })),
    ...day.blocks.map((b) => {
      const { at, until } = blockTime(b);
      return {
        at: b.starts_at, id: b.id,
        row: (
          <Row time={at} title="Bloqueado" off detail={`${b.staff_id ? (agenda.staff.find((s) => s.id === b.staff_id)?.name ?? '') : 'Todo el local'} · ${until}`}>
            {owner && <ConfirmButton disabled={busy} confirmText="Sí, quitar" onConfirm={() => void act(`unblock:${b.id}`, 'Horario liberado', () => api.unblock(shop.id, b.id))}>Quitar bloqueo</ConfirmButton>}
          </Row>
        ),
      };
    }),
  ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return <ul className="menu">{entries.map((e) => <Fragment key={e.id}>{e.row}</Fragment>)}</ul>;
}

/** What the screen was showing, kept in the history entry: going back finds it as it was. */
interface Place {
  date?: string;
  staff?: string;
}

const title = (d: AgendaDay, today: string) => {
  if (d.from === today) return `Hoy, ${longDay(today)}`;
  if (d.to === null) return `Desde el ${shortDay(d.from)}`;
  return d.from === d.to ? longDay(d.from) : `${shortDay(d.from)} al ${shortDay(d.to)}`;
};
const holds = (d: AgendaDay, day: string) => d.from <= day && (d.to === null || day <= d.to);

/** Every day in one list, with the calendar on top: it goes to a day, and follows the list. */
function DayList({ agenda, shop, place, busy, act, onView }: {
  agenda: Agenda; shop: Panel; place: Place; busy: boolean; act: Act; onView: (day: string) => void;
}) {
  const { today } = agenda;
  const owner = shop.role === 'owner';
  const navigate = useNavigate();
  const working = agenda.staff.filter((s) => s.has_hours);
  const [chosen, setChosen] = useState(place.staff);
  // A barber starts with their own appointments.
  const staff = chosen ?? (!owner && working.some((s) => s.id === agenda.me) ? agenda.me : EVERYONE);
  const [day, setDay] = useState(place.date ?? today);
  // The list starts today, or in the past day that was chosen.
  const [from, setFrom] = useState(day < today ? day : today);
  const [goal, setGoal] = useState<{ day: string } | undefined>(place.date ? { day: place.date } : undefined);
  const list = useRef<HTMLDivElement>(null);

  const appointments = useMemo(() => agenda.appointments.filter((a) => staff === EVERYONE || a.staff_id === staff), [agenda, staff]);
  const marks = useMemo(() => dayMarks(appointments, shop.timezone), [appointments, shop.timezone]);
  const days = useMemo(() => agendaDays(
    { appointments, blocks: agenda.blocks.filter((b) => staff === EVERYONE || b.staff_id === null || b.staff_id === staff) },
    { from: from < today ? from : today, today, timeZone: shop.timezone, person: staff !== EVERYONE },
  ), [appointments, agenda, staff, from, today, shop.timezone]);

  // Goes to the chosen day once it is in the list.
  useEffect(() => {
    if (!goal) return;
    const sections = [...(list.current?.children ?? [])] as HTMLElement[];
    const target = sections.find((el) => el.dataset.from! <= goal.day && (!el.dataset.to || goal.day <= el.dataset.to));
    target?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, [goal]);

  // While somebody moves the page, the calendar shows the day at the top. Not while it moves by itself.
  useEffect(() => {
    let byHand = false;
    const hand = () => { byHand = true; };
    const follow = () => {
      if (!byHand || !list.current) return;
      const sections = [...list.current.children] as HTMLElement[];
      const line = parseFloat(getComputedStyle(sections[0]!).scrollMarginTop) + 24;
      const top = sections.filter((el) => el.getBoundingClientRect().top < line).at(-1) ?? sections[0]!;
      const { from: first, to } = top.dataset;
      setDay((now) => (first! <= now && (!to || now <= to) ? now : first!));
    };
    const hands = ['wheel', 'touchmove', 'keydown'] as const;
    for (const e of hands) addEventListener(e, hand, { passive: true });
    const pointed = () => { byHand = false; };
    addEventListener('click', pointed, true);
    addEventListener('scroll', follow, { passive: true });
    return () => {
      for (const e of hands) removeEventListener(e, hand);
      removeEventListener('click', pointed, true);
      removeEventListener('scroll', follow);
    };
  }, []);

  const pick = (to: string) => {
    setDay(to);
    setFrom(to < today ? to : today);
    setGoal({ day: to });
  };
  const remember = () => void navigate('.', { replace: true, state: { date: day, staff: chosen } satisfies Place });
  const forms = { date: day };
  return (
    <>
      <Calendar sticky first={addDays(today, -PAST_DAYS)} last={addDays(today, YEAR)} today={today} value={day} marks={marks} onPick={pick} onView={onView}>
        {working.length > 1 && (
          <select aria-label="De quién" value={staff} onChange={(e) => setChosen(e.target.value)}>
            <option value={EVERYONE}>Todo el equipo</option>
            {working.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
      </Calendar>
      <div className="days" ref={list}>
        {days.map((d) => {
          const n = d.appointments.length;
          const rows = n + d.blocks.length > 0;
          return (
            <section key={d.from} className={`dgroup ${rows || holds(d, today) ? '' : 'none'}`} data-from={d.from} data-to={d.to ?? undefined}>
              <div className="dhead">
                <h3 className="capital">{title(d, today)}</h3>
                <span className="muted small">{n ? plural(n, 'turno', 'turnos') : d.blocked ? 'Bloqueado' : d.blocks.length ? '' : 'Sin turnos'}</span>
              </div>
              {rows && <DayRows day={d} agenda={agenda} shop={shop} busy={busy} act={act} onLeave={remember} />}
            </section>
          );
        })}
      </div>
      {owner && (
        <div className="actionbar stay">
          <div className="two">
            <Link className="btn big ghost" to={sectionUrl(shop.slug, 'block')} state={forms} onClick={remember}>Bloquear</Link>
            {shop.status === 'active' && <Link className="btn big" to={sectionUrl(shop.slug, 'booking')} state={forms} onClick={remember}><Icon name="book" />Anotar turno</Link>}
          </div>
        </div>
      )}
    </>
  );
}

/** The agenda: what waits for an answer, then every day from today. Owners answer and book; barbers look. */
export function AppointmentsTab({ shop, reload: reloadPanel }: { shop: Panel; reload: () => void }) {
  const place = (useLocation().state ?? {}) as Place;
  // Loaded from today, or from further back once somebody looks there.
  const now = dayIn(new Date().toISOString(), shop.timezone);
  const [since, setSince] = useState(place.date && place.date < now ? place.date : undefined);
  const { data, error, previous, reload } = useData(`agenda:${shop.id}:${since ?? ''}`,
    () => api.agenda(shop.id, since, YEAR + 1 + (since ? Math.max(0, daysBetween(since, now)) : 0)), 15_000);
  const { busy, act } = useAnswers(() => {
    reload();
    reloadPanel();
  });
  const agenda = data ?? previous;
  if (!agenda) return error ? <Failure error={error} retry={reload} /> : <Loading />;

  const owner = shop.role === 'owner';
  const working = agenda.staff.some((s) => s.has_hours);
  const look = (day: string) => {
    if (day < (since ?? agenda.today)) setSince(addDays(day, -LOOK_BACK_DAYS));
  };
  return (
    <>
      <h2 className="sr-only" ref={arrivalFocus}>Turnos</h2>
      {owner && agenda.pending.length > 0 && (
        <section className="sec" aria-label="Por aceptar">
          <h3>Por aceptar ({agenda.pending.length})</h3>
          <ul className="cards">{agenda.pending.map((a) => <Request key={a.id} a={a} shop={shop} busy={busy} act={act} />)}</ul>
        </section>
      )}
      {owner && agenda.orphans.length > 0 && (
        <section className="note" aria-label="Turnos de quien ya no está">
          <p><b>Turnos de alguien que ya no está en el equipo.</b> Cancelalos y anotalos con otra persona.</p>
          <ul className="list">
            {agenda.orphans.map((a) => (
              <li key={a.id} className="wraps">
                <div><b>{dayOf(a.starts_at, shop.timezone)} · {clock(a.starts_at, shop.timezone)}</b><div className="small">{a.customer.first_name} · {a.service}</div></div>
                <ConfirmButton danger label={a.customer.first_name ?? ''} disabled={busy} confirmText="Sí, cancelar" onConfirm={() => void act(`cancel:${a.id}`, 'Turno cancelado', (key) => api.cancelAppointment(shop.id, a.id, key))}>Cancelar turno</ConfirmButton>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="sec" aria-label="Agenda">
        {!working && (
          <Empty title="Faltan los horarios" level={3}>
            {owner
              ? <><p>Cargá cuándo atiende cada uno para que los clientes puedan pedir turno.</p><Link className="btn ghost" to={sectionUrl(shop.slug, 'hours')}>Cargar horarios</Link></>
              : 'El dueño todavía no cargó cuándo atiende cada uno.'}
          </Empty>
        )}
        {error && !data && <Failure error={error} retry={reload} />}
        <DayList agenda={agenda} shop={shop} place={place} busy={busy} act={act} onView={look} />
      </section>
    </>
  );
}
