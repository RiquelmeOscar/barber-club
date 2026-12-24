import { Link } from 'react-router';
import { IconBox, type IconName } from '../components/Icon.tsx';
import { arrivalFocus } from '../lib/focus.ts';
import { money, plural } from '../lib/format.ts';
import type { Panel } from '../lib/types.ts';
import { SECTIONS, sectionUrl, type Section } from './sections.ts';

/** "Corte $ 12.000 y 2 más" */
const summary = (items: string[], none: string) =>
  items.length === 0 ? none : items.length === 1 ? items[0]! : `${items[0]} y ${items.length - 1} más`;

const wait = (minutes: number) =>
  minutes === 0 ? 'sin espera' : minutes % 60 === 0 ? `${minutes / 60} h de espera` : `${minutes} min de espera`;

/** What is set up once in a while, with its current value. The most changed first. */
export function Local({ shop }: { shop: Panel }) {
  const row = (section: Section, icon: IconName, hint: string) => ({ section, icon, to: sectionUrl(shop.slug, section), title: SECTIONS[section].label, hint });
  const rows = [
    row('prices', 'price', summary(shop.services.map((s) => `${s.name} ${money(s.price)}`), 'Sin precios cargados')),
    row('hours', 'clock', 'Cuándo toma turnos cada uno'),
    row('rewards', 'gift', summary(shop.rewards.map((r) => `${r.name} (${r.cost} pts)`), 'Sin premios')),
    row('points', 'star', `${plural(shop.pts_per_visit, 'punto', 'puntos')} por corte · ${wait(shop.visit_cooldown_minutes)}`),
    row('identity', 'edit', [shop.name, shop.tagline].filter(Boolean).join(' · ')),
    row('team', 'team', 'Dueños, barberos e invitaciones'),
    { section: 'local' as const, icon: 'qr' as const, to: `/tarjeta/${shop.slug}`, title: 'Tarjeta QR', hint: 'Para imprimir y dejar en el local' },
    row('pause', 'pause', shop.status === 'paused' ? 'En pausa' : 'El club está activo'),
  ].filter((r) => SECTIONS[r.section].roles.includes(shop.role));
  return (
    <>
      <h2 ref={arrivalFocus}>Mi local</h2>
      <ul className="tiles">
        {rows.map((r) => (
          <li key={r.to}>
            <Link to={r.to}>
              <IconBox name={r.icon} />
              <b>{r.title}</b>
              <span className="muted small">{r.hint}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
