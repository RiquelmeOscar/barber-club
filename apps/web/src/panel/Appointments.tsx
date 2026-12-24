import { formatPhone } from '@barber/shared';
import { Fragment, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Chips } from '../components/Chips.tsx';
import { DateBox } from '../components/DateBox.tsx';
import { Avatar, Icon } from '../components/Icon.tsx';
import { useToast } from '../components/toast.ts';
import { ConfirmButton, Empty, Failure, Loading } from '../components/ui.tsx';
import { api } from '../lib/backend.ts';
import { arrivalFocus } from '../lib/focus.ts';
import { addDays, clock, dayOf, longDay } from '../lib/format.ts';
import { useAction, useData } from '../lib/hooks.ts';
import type { Agenda, AgendaBlock, AgendaItem, Panel } from '../lib/types.ts';
import { sectionUrl } from './sections.ts';

/** After answering one request the next takes its place: the end of a double tap must not answer it too. */
const DOUBLE_TAP_MS = 600;
const EVERYONE = 'all';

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

function Day({ agenda, shop, staff, act, busy }: {
  agenda: Agenda; shop: Panel; staff: string; busy: boolean; act: Act;
}) {
  const owner = shop.role === 'owner';
  const time = (iso: string) => clock(iso, shop.timezone);
  const mine = (id: string | null) => staff === EVERYONE || id === null || id === staff;
  const until = (b: AgendaBlock) => `Hasta ${dayOf(b.ends_at, shop.timezone)}, ${time(b.ends_at)}`;
  const entries = [
    ...agenda.appointments.filter((a) => mine(a.staff_id)).map((a) => ({
      at: a.starts_at, id: a.id,
      row: (
        <Row time={time(a.starts_at)} title={a.customer.first_name ?? 'Cliente dado de baja'} detail={`${a.service} · ${a.staff ?? 'Ex integrante'} · hasta ${time(a.ends_at)}`} tag={a.state === 'pending' ? 'Por aceptar' : undefined}>
          {a.customer.phone && <Link className="btn ghost" to={sectionUrl(shop.slug, 'customer')} state={{ phone: a.customer.phone }}>Ir a la ficha</Link>}
          {a.customer.phone && <span className="muted small">{formatPhone(a.customer.phone)}</span>}
          {owner && a.state === 'confirmed' && !a.over && (
            <ConfirmButton danger disabled={busy} confirmText="Sí, cancelar" onConfirm={() => void act(`cancel:${a.id}`, 'Turno cancelado', (key) => api.cancelAppointment(shop.id, a.id, key))}>Cancelar turno</ConfirmButton>
          )}
        </Row>
      ),
    })),
    ...agenda.blocks.filter((b) => mine(b.staff_id)).map((b) => ({
      at: b.starts_at, id: b.id,
      row: (
        <Row time={time(b.starts_at)} title="Bloqueado" off detail={`${b.staff_id ? (agenda.staff.find((s) => s.id === b.staff_id)?.name ?? '') : 'Todo el local'} · ${until(b)}`}>
          {owner && <ConfirmButton disabled={busy} confirmText="Sí, quitar" onConfirm={() => void act(`unblock:${b.id}`, 'Horario liberado', () => api.unblock(shop.id, b.id))}>Quitar bloqueo</ConfirmButton>}
        </Row>
      ),
    })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  if (entries.length === 0) return <Empty title="No hay turnos este día" level={3} />;
  return <ul className="menu">{entries.map((e) => <Fragment key={e.id}>{e.row}</Fragment>)}</ul>;
}

/** The agenda: what waits for an answer, then the day. Owners answer and book; barbers look. */
export function AppointmentsTab({ shop, reload: reloadPanel }: { shop: Panel; reload: () => void }) {
  const { state } = useLocation();
  const [date, setDate] = useState<string | undefined>((state as { date?: string } | null)?.date);
  const { data, error, previous, reload } = useData(`agenda:${shop.id}:${date ?? ''}`, () => api.agenda(shop.id, date), 15_000);
  const [chosen, setChosen] = useState<string>();
  const { busy, act } = useAnswers(() => {
    reload();
    reloadPanel();
  });
  const agenda = data ?? previous;
  if (!agenda) return error ? <Failure error={error} retry={reload} /> : <Loading />;

  const owner = shop.role === 'owner';
  const active = shop.status === 'active';
  const day = date ?? agenda.today;
  const working = agenda.staff.filter((s) => s.has_hours);
  // A barber starts with their own appointments.
  const staff = chosen ?? (!owner && working.some((s) => s.id === agenda.me) ? agenda.me : EVERYONE);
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

      <section className="sec" aria-label="Agenda del día">
        <h3 className="capital">{longDay(day)}{day === agenda.today && ' · Hoy'}</h3>
        <div className="daynav">
          <button className="round" type="button" aria-label="Día anterior" onClick={() => setDate(addDays(day, -1))}><Icon name="back" /></button>
          <input type="date" aria-label="Ir a otra fecha" value={day} onChange={(e) => e.target.value && setDate(e.target.value)} />
          <button className="round" type="button" aria-label="Día siguiente" onClick={() => setDate(addDays(day, 1))}><Icon name="next" /></button>
        </div>
        {working.length > 1 && (
          <Chips label="De quién" strip value={staff} onChange={setChosen}
            options={[{ value: EVERYONE, text: 'Todos' }, ...working.map((s) => ({ value: s.id, text: s.name }))]} />
        )}
        {working.length === 0 && (
          <Empty title="Faltan los horarios" level={3}>
            {owner
              ? <><p>Cargá cuándo atiende cada uno para que los clientes puedan pedir turno.</p><Link className="btn ghost" to={sectionUrl(shop.slug, 'hours')}>Cargar horarios</Link></>
              : 'El dueño todavía no cargó cuándo atiende cada uno.'}
          </Empty>
        )}
        {error && !data && <Failure error={error} retry={reload} />}
        {(working.length > 0 || agenda.appointments.length > 0) && (
          <div className={data ? '' : 'stale'} aria-busy={!data}>
            <Day agenda={agenda} shop={shop} staff={staff} busy={busy} act={act} />
          </div>
        )}
      </section>
      {owner && <Link className="btn ghost" to={sectionUrl(shop.slug, 'block')} state={{ date: day }}>Bloquear horario</Link>}
      {owner && active && (
        <div className="actionbar">
          <Link className="btn big" to={sectionUrl(shop.slug, 'booking')} state={{ date: day }}><Icon name="book" />Anotar turno</Link>
        </div>
      )}
    </>
  );
}
