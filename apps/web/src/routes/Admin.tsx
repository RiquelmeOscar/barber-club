import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { Icon } from '../components/Icon.tsx';
import { useToast } from '../components/toast.ts';
import { TopBar } from '../components/TopBar.tsx';
import { Empty, Failure, Field, InviteLink, Loading, PageFailure, ReasonForm } from '../components/ui.tsx';
import { api } from '../lib/backend.ts';
import { plural, shortDate } from '../lib/format.ts';
import { useAction, useData } from '../lib/hooks.ts';
import type { AdminShop, Invite, ShopStatus } from '../lib/types.ts';
import { AccountMenu } from '../panel/Shell.tsx';

const DAY = 86_400_000;

function StatusTag({ shop }: { shop: AdminShop }) {
  if (shop.status === 'archived') return <span className="tag">Archivada</span>;
  if (shop.status === 'paused') return <span className="tag warn">En pausa</span>;
  if (!shop.setup_completed) return <span className="tag warn">Pendiente de configuración</span>;
  return <span className="tag ok">Activa</span>;
}

function ShopItem({ shop, now, reload, onInvite }: { shop: AdminShop; now: number; reload: () => void; onInvite: (i: Invite) => void }) {
  const toast = useToast();
  const { busy, run } = useAction();
  const [asking, setAsking] = useState<Exclude<ShopStatus, 'active'> | null>(null);
  const late = !shop.setup_completed && shop.status === 'active' && now - Date.parse(shop.created_at) > 7 * DAY;

  const change = async (status: ShopStatus, reason?: string) => {
    const done = await run(`status:${status}`, async () => (await api.setStatus(shop.id, status, reason), true));
    if (!done) return;
    setAsking(null);
    toast('Estado actualizado');
    reload();
  };
  const resend = async () => {
    const invite = await run('invite', () => api.invite(shop.id, shop.pending_owner!, 'owner'));
    if (invite) onInvite(invite);
  };

  return (
    <li className="shop">
      <div className="shop-top">
        <h3>{shop.name}</h3>
        <StatusTag shop={shop} />
      </div>
      <p className="small">{plural(shop.customers, 'cliente', 'clientes')} · {plural(shop.visits_7d, 'corte', 'cortes')} en 7 días · {plural(shop.barbers, 'barbero', 'barberos')}</p>
      <p className="muted small break">{shop.owners.length ? `Dueño: ${shop.owners.join(', ')}` : `Dueño invitado: ${shop.pending_owner ?? 'nadie'}`}</p>
      {late && <p className="note">Pasaron más de 7 días y el dueño no terminó la configuración.</p>}
      <Link className="btn ghost" to={`/panel/${shop.slug}`} aria-label={`Abrir ${shop.name} como soporte`}>Abrir como soporte</Link>
      <details>
        <summary>Más opciones<span className="sr-only"> de {shop.name}</span></summary>
        <p className="muted small break">/b/{shop.slug} · Alta: {shortDate(shop.created_at)}</p>
        {asking ? (
          <ReasonForm
            label={asking === 'paused' ? 'Motivo de la pausa' : 'Motivo para archivar (el club deja de verse)'}
            submit={asking === 'paused' ? 'Pausar' : 'Archivar'}
            busy={busy}
            onSubmit={(reason) => void change(asking, reason)}
            onCancel={() => setAsking(null)}
          />
        ) : (
          <div className="actions">
            {shop.pending_owner && <button className="btn ghost" type="button" disabled={busy} onClick={() => void resend()}>Reenviar invitación</button>}
            {shop.status === 'active' && <button className="btn ghost" type="button" onClick={() => setAsking('paused')}>Pausar</button>}
            {shop.status !== 'active' && <button className="btn ghost" type="button" disabled={busy} onClick={() => void change('active')}>Reactivar</button>}
            {shop.status !== 'archived' && <button className="btn ghost" type="button" onClick={() => setAsking('archived')}>Archivar</button>}
          </div>
        )}
      </details>
    </li>
  );
}

function NewShop({ onCreated }: { onCreated: (invite: Invite) => void }) {
  const toast = useToast();
  const { busy, run } = useAction();
  const [form, setForm] = useState({ name: '', email: '', slug: '' });
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const create = async () => {
    const shop = await run('create', () => api.createShop(form.name, form.email, form.slug.trim().toLowerCase()));
    if (!shop) return;
    toast(`Barbería creada en /b/${shop.slug}`);
    onCreated(shop.invite);
  };
  return (
    <section className="panel">
      <h2>Nueva barbería</h2>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void create(); }}>
        <Field label="Nombre">{(p) => <input {...p} required minLength={2} maxLength={40} value={form.name} onChange={set('name')} autoComplete="off" />}</Field>
        <Field label="Email del dueño">{(p) => <input {...p} type="email" required value={form.email} onChange={set('email')} autoComplete="off" />}</Field>
        <Field label="Link (opcional)" hint="Vacío: se arma con el nombre. Solo minúsculas, números y guiones.">
          {(p) => <input {...p} maxLength={40} placeholder="barberia-el-negro" value={form.slug} onChange={set('slug')} autoComplete="off" autoCapitalize="none" />}
        </Field>
        <button className="btn big" disabled={busy}>Crear e invitar al dueño</button>
      </form>
    </section>
  );
}

export default function Admin() {
  const { '*': path = '' } = useParams();
  const navigate = useNavigate();
  const { data, error, reload } = useData('admin', async () => ({ shops: await api.adminShops(), now: Date.now() }));
  const [invite, setInvite] = useState<Invite | null>(null);
  const creating = path === 'nueva';
  if (!creating && path) return <Navigate to="/admin" replace />;
  if (!data && error) return <PageFailure error={error} retry={reload} />;

  const onInvite = (created: Invite) => {
    setInvite(created);
    reload();
    window.scrollTo(0, 0);
  };
  const list = (shops: AdminShop[]) => (
    <ul className="shops">{shops.map((s) => <ShopItem key={s.id} shop={s} now={data!.now} reload={reload} onInvite={onInvite} />)}</ul>
  );
  const open = data?.shops.filter((s) => s.status !== 'archived') ?? [];
  const archived = data?.shops.filter((s) => s.status === 'archived') ?? [];
  return (
    <>
      <TopBar photo="lamps" title="Plataforma" tag="Administrador" page={creating ? 'Nueva barbería' : undefined}><AccountMenu /></TopBar>
      <main className="wrap wide">
        {!data && <Loading />}
        {data && creating && (
          <>
            <Link className="back" to="/admin"><Icon name="back" />Barberías</Link>
            <NewShop onCreated={(created) => { onInvite(created); void navigate('/admin', { replace: true }); }} />
          </>
        )}
        {data && !creating && (
          <>
            {error && <Failure error={error} retry={reload} />}
            {invite && <InviteLink key={invite.token} email={invite.email} token={invite.token} />}
            <div className="shop-top">
              <h2>Barberías</h2>
              <Link className="btn" to="/admin/nueva">Nueva barbería</Link>
            </div>
            {open.length ? list(open) : <section className="panel"><Empty title="Todavía no hay barberías" level={3}>Creá la primera con el botón de arriba.</Empty></section>}
            {archived.length > 0 && <details><summary>Archivadas ({archived.length})</summary>{list(archived)}</details>}
          </>
        )}
      </main>
    </>
  );
}
