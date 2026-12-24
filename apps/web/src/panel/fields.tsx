// Configuration form pieces, shared by the screens of Mi local and the setup wizard.
import type { Settings } from '@barber/shared';
import type { ComponentType, Dispatch, SetStateAction } from 'react';
import { Field } from '../components/ui.tsx';
import type { Panel } from '../lib/types.ts';
import type { SettingsSection } from './sections.ts';

/** Row ids are for React only: new rows have no database id yet. */
export type Draft = Omit<Settings, 'rewards' | 'services'> & {
  rewards: (Settings['rewards'][number] & { row: string })[];
  services: (Settings['services'][number] & { row: string })[];
};
export interface DraftProps {
  draft: Draft;
  setDraft: Dispatch<SetStateAction<Draft>>;
}

const row = () => crypto.randomUUID();
export const toDraft = (shop: Panel): Draft => ({
  name: shop.name,
  tagline: shop.tagline ?? '',
  brand_color: shop.brand_color,
  pts_per_visit: shop.pts_per_visit,
  pts_per_referral: shop.pts_per_referral,
  pts_welcome: shop.pts_welcome,
  visit_cooldown_minutes: shop.visit_cooldown_minutes,
  rewards: shop.rewards.map((r) => ({ ...r, row: r.id ?? row() })),
  services: shop.services.map((s) => ({ ...s, row: s.id ?? row() })),
});

export const REWARD_TEMPLATES = {
  'Solo corte gratis': [{ name: 'Corte gratis', description: '', cost: 100 }],
  'Descuento + corte gratis': [
    { name: '10% de descuento', description: 'En tu próximo corte', cost: 50 },
    { name: 'Corte gratis', description: '', cost: 100 },
  ],
  'Sin premios': [],
};

// An empty box is NaN, not 0: the validation asks for a number instead of saving a zero.
function NumberInput({ value, onChange, ...rest }: { value: number; onChange: (n: number) => void; id: string; max: number; min?: number }) {
  return (
    <input {...rest} type="number" inputMode="numeric" min={rest.min ?? 0} step={1} value={Number.isNaN(value) ? '' : value}
      onChange={(e) => onChange(e.target.valueAsNumber)} />
  );
}

export function IdentityFields({ draft, setDraft }: DraftProps) {
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  return (
    <div>
      <div className="grid2">
        <Field label="Nombre">{(p) => <input {...p} maxLength={40} value={draft.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
        <Field label="Frase corta">{(p) => <input {...p} maxLength={30} value={draft.tagline ?? ''} onChange={(e) => set({ tagline: e.target.value })} />}</Field>
        <Field label="Color de la marca" hint="Ilumina el espejo del encabezado y se usa en la barra de avance y la tarjeta.">
          {(p) => <input {...p} type="color" value={draft.brand_color} onChange={(e) => set({ brand_color: e.target.value })} />}
        </Field>
      </div>
    </div>
  );
}

export function RulesFields({ draft, setDraft }: DraftProps) {
  const number = (key: 'pts_per_visit' | 'pts_per_referral' | 'pts_welcome' | 'visit_cooldown_minutes', label: string, hint: string, max = 1000) => (
    <Field label={label} hint={hint}>
      {(p) => <NumberInput {...p} max={max} value={draft[key]} onChange={(n) => setDraft((d) => ({ ...d, [key]: n }))} />}
    </Field>
  );
  return (
    <div>
      <div className="grid2">
        {number('pts_per_visit', 'Por cada corte', 'Lo que suma el cliente cada vez que viene.')}
        {number('pts_per_referral', 'Por cada amigo invitado', 'Se acredita en el primer corte del amigo. 0 para desactivar.')}
        {number('pts_welcome', 'Al anotarse', 'Un empujón para arrancar. 0 para desactivar.')}
        {number('visit_cooldown_minutes', 'Minutos entre cortes', 'Evita cargar dos veces el mismo corte.', 1440)}
      </div>
    </div>
  );
}

export function RewardsFields({ draft, setDraft }: DraftProps) {
  const edit = (id: string, patch: Partial<Draft['rewards'][number]>) =>
    setDraft((d) => ({ ...d, rewards: d.rewards.map((r) => (r.row === id ? { ...r, ...patch } : r)) }));
  return (
    <div>
      {draft.rewards.map((r) => (
        <div className="item" key={r.row}>
          <Field label="Premio">{(p) => <input {...p} maxLength={40} value={r.name} onChange={(e) => edit(r.row, { name: e.target.value })} />}</Field>
          <Field label="Puntos" className="full">{(p) => <NumberInput {...p} min={1} max={100000} value={r.cost} onChange={(cost) => edit(r.row, { cost })} />}</Field>
          <Field label="Detalle">{(p) => <input {...p} maxLength={80} value={r.description ?? ''} onChange={(e) => edit(r.row, { description: e.target.value })} />}</Field>
          <button type="button" className="btn ghost" aria-label={`Quitar premio ${r.name}`}
            onClick={() => setDraft((d) => ({ ...d, rewards: d.rewards.filter((x) => x.row !== r.row) }))}>Quitar</button>
        </div>
      ))}
      <button type="button" className="btn ghost" disabled={draft.rewards.length >= 20}
        onClick={() => setDraft((d) => ({ ...d, rewards: [...d.rewards, { row: row(), name: '', description: '', cost: 100 }] }))}>Agregar premio</button>
      <p className="muted small mt-2">Si no querés ofrecer premios, dejá la lista vacía. En la tarjeta impresa entran 4.</p>
    </div>
  );
}

export function RewardTemplates({ setDraft }: Pick<DraftProps, 'setDraft'>) {
  return (
    <div>
      <p className="label">Empezá con una plantilla</p>
      <div className="actions">
        {Object.entries(REWARD_TEMPLATES).map(([label, rewards]) => (
          <button key={label} type="button" className="btn ghost"
            onClick={() => setDraft((d) => ({ ...d, rewards: rewards.map((r) => ({ ...r, row: row() })) }))}>{label}</button>
        ))}
      </div>
    </div>
  );
}

export function ServicesFields({ draft, setDraft }: DraftProps) {
  const edit = (id: string, patch: Partial<Draft['services'][number]>) =>
    setDraft((d) => ({ ...d, services: d.services.map((s) => (s.row === id ? { ...s, ...patch } : s)) }));
  return (
    <div>
      {draft.services.map((s) => (
        <div className="item three" key={s.row}>
          <Field label="Servicio">{(p) => <input {...p} maxLength={40} value={s.name} onChange={(e) => edit(s.row, { name: e.target.value })} />}</Field>
          <Field label="Precio ($)">{(p) => <NumberInput {...p} max={10000000} value={s.price} onChange={(price) => edit(s.row, { price })} />}</Field>
          <Field label="Dura (minutos)">{(p) => <NumberInput {...p} min={5} max={240} value={s.duration_minutes ?? 30} onChange={(duration_minutes) => edit(s.row, { duration_minutes })} />}</Field>
          <button type="button" className="btn ghost" aria-label={`Quitar servicio ${s.name}`}
            onClick={() => setDraft((d) => ({ ...d, services: d.services.filter((x) => x.row !== s.row) }))}>Quitar</button>
        </div>
      ))}
      <button type="button" className="btn ghost" disabled={draft.services.length >= 30}
        onClick={() => setDraft((d) => ({ ...d, services: [...d.services, { row: row(), name: '', price: 0, duration_minutes: 30 }] }))}>Agregar servicio</button>
      <p className="muted small mt-2">En la tarjeta impresa entran 4.</p>
    </div>
  );
}

/** What each part shows and which settings it saves. */
export const SETTINGS_PARTS: Record<SettingsSection, { keys: readonly (keyof Settings)[]; Fields: ComponentType<DraftProps> }> = {
  prices: { keys: ['services'], Fields: ServicesFields },
  rewards: { keys: ['rewards'], Fields: RewardsFields },
  points: { keys: ['pts_per_visit', 'pts_per_referral', 'pts_welcome', 'visit_cooldown_minutes'], Fields: RulesFields },
  identity: { keys: ['name', 'tagline', 'brand_color'], Fields: IdentityFields },
};
