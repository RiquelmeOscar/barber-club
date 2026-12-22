import { weekSchema, type Week } from '@barber/shared';
import { useState } from 'react';
import { useToast } from '../components/toast.ts';
import { Failure, Field, Loading } from '../components/ui.tsx';
import { api } from '../lib/backend.ts';
import { arrivalFocus } from '../lib/focus.ts';
import { useAction, useData } from '../lib/hooks.ts';
import type { Panel, StaffHours } from '../lib/types.ts';
import { UnsavedGuard } from './UnsavedGuard.tsx';

const DAYS = [[1, 'Lunes'], [2, 'Martes'], [3, 'Miércoles'], [4, 'Jueves'], [5, 'Viernes'], [6, 'Sábado'], [0, 'Domingo']] as const;
const MAX_RANGES = 3;

type Range = Week[number] & { row: string };
const range = (weekday: number, opens = '', closes = ''): Range => ({ row: crypto.randomUUID(), weekday, opens, closes });

function WeekEditor({ shop, person, onDirty, onSaved }: { shop: Panel; person: StaffHours; onDirty: (dirty: boolean) => void; onSaved: () => void }) {
  const toast = useToast();
  const { busy, run } = useAction();
  const [ranges, setRanges] = useState<Range[]>(() => person.hours.map((h) => range(h.weekday, h.opens, h.closes)));
  const [dirty, setDirty] = useState(false);
  const [problem, setProblem] = useState('');
  const change = (next: Range[]) => {
    setRanges(next);
    setDirty(true);
    onDirty(true);
  };
  const edit = (row: string, patch: Partial<Range>) => change(ranges.map((r) => (r.row === row ? { ...r, ...patch } : r)));

  const save = async () => {
    const parsed = weekSchema.safeParse(ranges);
    if (!parsed.success) return setProblem(parsed.error.issues[0]?.message ?? 'Revisá las horas.');
    setProblem('');
    if (!(await run('hours', async () => (await api.saveHours(shop.id, person.id, parsed.data), true), (e) => setProblem(e.userMessage)))) return;
    setDirty(false);
    onDirty(false);
    toast('Horarios guardados');
    onSaved();
  };

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
      {DAYS.map(([weekday, name]) => {
        const own = ranges.filter((r) => r.weekday === weekday);
        return (
          <section className="day" key={weekday} aria-label={name}>
            <h3>{name}{own.length === 0 && <span className="muted small"> · No atiende</span>}</h3>
            {own.map((r) => (
              <div className="hours mt-2" key={r.row}>
                <Field label="Desde">{(p) => <input {...p} type="time" step={300} value={r.opens} onChange={(e) => edit(r.row, { opens: e.target.value })} />}</Field>
                <Field label="Hasta">{(p) => <input {...p} type="time" step={300} value={r.closes} onChange={(e) => edit(r.row, { closes: e.target.value })} />}</Field>
                <button type="button" className="btn ghost" aria-label={`Quitar franja del ${name.toLowerCase()}`} onClick={() => change(ranges.filter((x) => x.row !== r.row))}><span aria-hidden="true">×</span></button>
              </div>
            ))}
            <div className="actions mt-2">
              {own.length < MAX_RANGES && (
                <button type="button" className="btn ghost" aria-label={`Agregar franja el ${name.toLowerCase()}`}
                  onClick={() => change([...ranges, own.length ? range(weekday) : range(weekday, '10:00', '20:00')])}>Agregar franja</button>
              )}
              {own.length > 0 && (
                <button type="button" className="btn ghost" aria-label={`Copiar el ${name.toLowerCase()} a los demás días`}
                  onClick={() => change(DAYS.flatMap(([d]) => (d === weekday ? own : own.map((r) => range(d, r.opens, r.closes)))))}>Copiar a los demás días</button>
              )}
            </div>
          </section>
        );
      })}
      <div className="actionbar">
        {problem ? <p className="error" role="alert">{problem}</p> : dirty && <p className="small">Tenés cambios sin guardar.</p>}
        <button className="btn big" disabled={busy}>Guardar</button>
      </div>
      <UnsavedGuard dirty={dirty} />
    </form>
  );
}

/** When each person of the team takes appointments. Whoever has no hours is not offered to customers. */
export function HoursScreen({ shop }: { shop: Panel }) {
  const { data, error, reload } = useData(`hours:${shop.id}`, () => api.hours(shop.id));
  const [chosen, setChosen] = useState<string>();
  const [dirty, setDirty] = useState(false);
  if (!data) return error ? <Failure error={error} retry={reload} /> : <Loading />;
  const person = data.find((p) => p.id === chosen) ?? data[0];
  if (!person) return null;
  return (
    <>
      <h2 ref={arrivalFocus}>Horarios</h2>
      <div className="stack">
        <Field label="De quién" hint={dirty ? 'Guardá antes de pasar a otra persona.' : 'El nombre se va a ver en la página de turnos. Quien no tiene horarios no aparece.'}>
          {(p) => (
            <select {...p} value={person.id} disabled={dirty} onChange={(e) => setChosen(e.target.value)}>
              {data.map((s) => <option key={s.id} value={s.id}>{s.name}{s.hours.length === 0 && ' (sin horarios)'}</option>)}
            </select>
          )}
        </Field>
        <WeekEditor key={person.id} shop={shop} person={person} onDirty={setDirty} onSaved={reload} />
      </div>
    </>
  );
}
