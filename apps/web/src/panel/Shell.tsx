import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { TopBar } from '../components/TopBar.tsx';
import { Failure, Loading } from '../components/ui.tsx';
import { api } from '../lib/backend.ts';
import { SHOW_TEST_PROFILES } from '../lib/env.ts';
import { ROLE_LABEL } from '../lib/format.ts';
import { useData } from '../lib/hooks.ts';
import type { Panel } from '../lib/types.ts';
import { navFor, SECTIONS, sectionUrl, type Section } from './sections.ts';

/** Everything that is not daily work: other shops, the customer's view and leaving. */
export function AccountMenu({ shop }: { shop?: Panel }) {
  const { data, error, reload } = useData('me', api.me);
  const others = data?.shops.filter((s) => s.slug !== shop?.slug) ?? [];
  return (
    <>
      {!data && (error ? <Failure error={error} retry={reload} /> : <Loading />)}
      {others.length > 0 && (
        <>
          <h3>{shop ? 'Cambiar de barbería' : 'Tus barberías'}</h3>
          <ul className="menu">
            {others.map((s) => (
              <li key={s.slug}>
                <Link to={`/panel/${s.slug}`}>
                  <span><b>{s.name}</b><span className="muted small"> · {ROLE_LABEL[s.role]}{s.status === 'paused' && ' · En pausa'}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <ul className="menu">
        {shop && data?.is_admin && <li><Link to="/admin">Ir a la plataforma</Link></li>}
        {shop && <li><Link to={`/b/${shop.slug}`} target="_blank">Ver como cliente</Link></li>}
        {/* In the demo the button is always in sight, in the demo bar: one is enough. */}
        {!SHOW_TEST_PROFILES && <li><button type="button" onClick={() => void api.signOut()}>Cerrar sesión</button></li>}
      </ul>
      {data && <p className="muted small break">Entraste como {data.email}</p>}
    </>
  );
}

export function ShopBar({ shop, section }: { shop: Panel; section?: Section }) {
  return (
    <TopBar title={shop.name} tag={ROLE_LABEL[shop.role]} page={section && SECTIONS[section].label}>
      <AccountMenu shop={shop} />
    </TopBar>
  );
}

const ICONS: Partial<Record<Section, ReactNode>> = {
  cashier: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M8.5 7.8 20 18M8.5 16.2 20 6" /></>,
  appointments: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></>,
  activity: <path d="M4 6h16M4 12h16M4 18h10" />,
  local: <path d="M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6" />,
};

/** Bottom bar on phones, side column on wide screens. */
export function MainNav({ shop, section }: { shop: Panel; section: Section }) {
  return (
    <nav className="appnav" aria-label="Secciones del panel">
      {navFor(shop.role).map((s) => (
        <Link key={s} to={sectionUrl(shop.slug, s)} aria-current={SECTIONS[section].nav === s ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">{ICONS[s]}</svg>
          <span>
            {SECTIONS[s].label}
            {s === 'appointments' && !!shop.pending_appointments && (
              <> <span className="badge num">{shop.pending_appointments}<span className="sr-only"> por aceptar</span></span></>
            )}
          </span>
        </Link>
      ))}
    </nav>
  );
}

export function Back({ shop, to }: { shop: Panel; to: Section }) {
  return <Link className="back" to={sectionUrl(shop.slug, to)}><span aria-hidden="true">‹</span> {SECTIONS[to].label}</Link>;
}
