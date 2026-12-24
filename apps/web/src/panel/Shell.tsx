import { Link } from 'react-router';
import { Chevron, Icon, IconBox, type IconName } from '../components/Icon.tsx';
import type { Photo } from '../components/Scene.tsx';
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
                  <IconBox name="shop" />
                  <span className="grow"><b>{s.name}</b><span className="muted small"> · {ROLE_LABEL[s.role]}{s.status === 'paused' && ' · En pausa'}</span></span>
                  <Chevron />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <ul className="menu">
        {shop && data?.is_admin && <li><Link to="/admin"><IconBox name="team" /><span className="grow">Ir a la plataforma</span><Chevron /></Link></li>}
        {shop && <li><Link to={`/b/${shop.slug}`} target="_blank"><IconBox name="user" /><span className="grow">Ver como cliente</span><Chevron /></Link></li>}
        {/* In the demo the button is always in sight, in the demo bar: one is enough. */}
        {!SHOW_TEST_PROFILES && <li><button type="button" onClick={() => void api.signOut()}><IconBox name="undo" /><span className="grow">Cerrar sesión</span></button></li>}
      </ul>
      {data && <p className="muted small break">Entraste como {data.email}</p>}
    </>
  );
}

/** One photo per destination of the bar. The screens inside it keep it, so the place feels the same. */
const PHOTOS: Partial<Record<Section, Photo>> = { cashier: 'mirror', appointments: 'chair', activity: 'tools', local: 'wall' };

export function ShopBar({ shop, section }: { shop: Panel; section?: Section }) {
  return (
    <TopBar photo={(section && PHOTOS[SECTIONS[section].nav]) ?? 'mirror'} title={shop.name} tag={ROLE_LABEL[shop.role]} page={section && SECTIONS[section].label}>
      <AccountMenu shop={shop} />
    </TopBar>
  );
}

const ICONS: Partial<Record<Section, IconName>> = { cashier: 'cut', appointments: 'calendar', activity: 'activity', local: 'shop' };

/** Bottom bar on phones, side column on wide screens. */
export function MainNav({ shop, section }: { shop: Panel; section: Section }) {
  return (
    <nav className="appnav" aria-label="Secciones del panel">
      <div className="appnav-in">
      {navFor(shop.role).map((s) => (
        <Link key={s} to={sectionUrl(shop.slug, s)} aria-current={SECTIONS[section].nav === s ? 'page' : undefined}>
          <Icon name={ICONS[s] ?? 'shop'} />
          <span>
            {SECTIONS[s].label}
            {s === 'appointments' && !!shop.pending_appointments && (
              <> <span className="badge num">{shop.pending_appointments}<span className="sr-only"> por aceptar</span></span></>
            )}
          </span>
        </Link>
      ))}
      </div>
    </nav>
  );
}

export function Back({ shop, to }: { shop: Panel; to: Section }) {
  return <Link className="back" to={sectionUrl(shop.slug, to)}><Icon name="back" />{SECTIONS[to].label}</Link>;
}
