import { useEffect, useState, type CSSProperties } from 'react';
import { Navigate, useLocation, useNavigationType, useParams } from 'react-router';
import { Empty, Loading, PageFailure } from '../components/ui.tsx';
import { api } from '../lib/backend.ts';
import { lastShop } from '../lib/entry.ts';
import { useData, useMedia } from '../lib/hooks.ts';
import type { Panel as PanelData } from '../lib/types.ts';
import { ActivityTab } from '../panel/Activity.tsx';
import { AppointmentsTab } from '../panel/Appointments.tsx';
import { BlockScreen, BookingScreen } from '../panel/Booking.tsx';
import { Cashier } from '../panel/Cashier.tsx';
import { CustomerScreen } from '../panel/CustomerScreen.tsx';
import { HoursScreen } from '../panel/Hours.tsx';
import { Local } from '../panel/Local.tsx';
import { resolveSection, SECTIONS, sectionUrl, type Section } from '../panel/sections.ts';
import { PauseScreen, SettingsScreen } from '../panel/Settings.tsx';
import { Setup } from '../panel/Setup.tsx';
import { Back, MainNav, ShopBar } from '../panel/Shell.tsx';
import { TeamTab } from '../panel/Team.tsx';

/** Sections made of loose cards; the others are one form or one list in a panel. */
const LOOSE: Section[] = ['appointments', 'activity', 'local'];

function Content({ shop, section, reload }: { shop: PanelData; section: Section; reload: () => void }) {
  const { key, state } = useLocation();
  const wide = useMedia('(min-width: 900px)');
  const [changes, setChanges] = useState(0);
  const back = SECTIONS[section].nav;
  // The phone travels in the history entry, never in the address.
  const { phone, list } = (state ?? {}) as { phone?: string; list?: string };
  if (section === 'customer' && !phone) return <Navigate to={sectionUrl(shop.slug, 'cashier')} replace />;

  if (back === 'cashier') {
    const open = section === 'customer' ? phone : undefined;
    // Keyed by visit: touching "Caja" again leaves it ready for the next customer.
    const visit = (open && list) || key;
    const cashier = <section className="screen"><Cashier key={visit} shop={shop} visit={visit} selected={open} refresh={changes} /></section>;
    const card = open && <section className="screen"><CustomerScreen key={open} shop={shop} phone={open} onChange={() => setChanges((n) => n + 1)} /></section>;
    if (wide) {
      return (
        <div className="duo">
          {cashier}
          {card || <section className="panel"><Empty title="Elegí un cliente">O escribí un teléfono nuevo para anotarlo.</Empty></section>}
        </div>
      );
    }
    return card ? <><Back shop={shop} to="cashier" />{card}</> : cashier;
  }
  return (
    <>
      {back !== section && <Back shop={shop} to={back} />}
      <section className={LOOSE.includes(section) ? 'screen' : 'panel'}>
        {section === 'appointments' && <AppointmentsTab key={key} shop={shop} reload={reload} />}
        {section === 'booking' && <BookingScreen shop={shop} />}
        {section === 'block' && <BlockScreen shop={shop} />}
        {section === 'hours' && <HoursScreen shop={shop} />}
        {section === 'activity' && <ActivityTab shop={shop} />}
        {section === 'local' && <Local shop={shop} />}
        {(section === 'prices' || section === 'rewards' || section === 'points' || section === 'identity') && (
          <SettingsScreen key={section} shop={shop} section={section} reload={reload} />
        )}
        {section === 'pause' && <PauseScreen shop={shop} reload={reload} />}
        {section === 'team' && <TeamTab shop={shop} reload={reload} />}
      </section>
    </>
  );
}

export default function Panel() {
  const { slug = '', '*': path = '' } = useParams();
  // Polling also picks up a role change or a pause made from another device.
  const { data: shop, error, reload } = useData(`panel:${slug}`, () => api.panel(slug), 15_000);
  const { pathname } = useLocation();
  const arrived = useNavigationType();
  useEffect(() => {
    if (arrived !== 'POP') window.scrollTo(0, 0);
  }, [pathname, arrived]);
  const mine = shop && shop.role !== 'support' ? shop.slug : undefined;
  useEffect(() => {
    if (mine) lastShop.set(mine);
  }, [mine]);

  if (error && (!shop || error.code === 'NOT_MEMBER')) return <PageFailure error={error} retry={reload} />;
  if (!shop) return <main className="wrap"><Loading /></main>;

  const settingUp = shop.role === 'owner' && !shop.setup_completed;
  const section = resolveSection(shop.role, path);
  if (!settingUp && path !== SECTIONS[section].path) return <Navigate to={sectionUrl(slug, section)} replace />;
  return (
    <div style={{ '--shop': shop.brand_color } as CSSProperties}>
      <ShopBar shop={shop} section={settingUp ? undefined : section} />
      <div className="shell">
        {!settingUp && <MainNav shop={shop} section={section} />}
        <main className="wrap wide">
          {error && <p className="note" role="status">{error.userMessage}</p>}
          {shop.role === 'support' && <p className="note"><b>Estás como soporte.</b> Este acceso quedó registrado. No ves datos de clientes.</p>}
          {shop.status !== 'active' && (
            <p className="note"><b>La barbería está en pausa.</b> Los clientes pueden ver sus puntos, pero no se registran movimientos.</p>
          )}
          {settingUp ? <Setup shop={shop} reload={reload} /> : <Content shop={shop} section={section} reload={reload} />}
        </main>
      </div>
    </div>
  );
}
