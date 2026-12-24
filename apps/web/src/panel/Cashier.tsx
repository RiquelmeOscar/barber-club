import { formatPhone } from '@barber/shared';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Avatar, Chevron, Icon } from '../components/Icon.tsx';
import { Empty, Failure, Field, Loading } from '../components/ui.tsx';
import { api } from '../lib/backend.ts';
import { plural } from '../lib/format.ts';
import { useData } from '../lib/hooks.ts';
import { arrivalFocus } from '../lib/focus.ts';
import type { Customer, Panel } from '../lib/types.ts';
import { readSearch } from './search.ts';
import { sectionUrl } from './sections.ts';

const TYPING_MS = 200;

function Rows({ shop, customers, visit, selected }: { shop: Panel; customers: Customer[]; visit: string; selected?: string }) {
  return (
    <ul className="menu">
      {customers.map((c) => (
        <li key={c.id}>
          <Link to={sectionUrl(shop.slug, 'customer')} state={{ phone: c.phone, list: visit }} aria-current={c.phone === selected ? 'true' : undefined}>
            <Avatar name={c.first_name} />
            <span className="grow"><b>{c.first_name}</b><span className="muted small block">{formatPhone(c.phone)} · {plural(c.visits, 'visita', 'visitas')}</span></span>
            <span className="pts num"><b>{c.balance}</b> <span className="muted small">pts</span></span>
            <Chevron />
          </Link>
        </li>
      ))}
    </ul>
  );
}

interface Props {
  shop: Panel;
  /** Identifies this stay at the list. Customers opened from it carry it, so next to them the list stays as it was. */
  visit: string;
  /** Phone of the customer open beside the list, on wide screens. */
  selected?: string;
  /** Changes when that customer does. */
  refresh: number;
}

/** One box for everyone: pick the customer from the list, or sign up a phone that is not there. */
export function Cashier({ shop, visit, selected, refresh }: Props) {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [settled, setSettled] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), TYPING_MS);
    return () => clearTimeout(timer);
  }, [text]);
  const { query, phone } = readSearch(settled);
  const { data, error, previous, reload } = useData(`customers:${shop.id}:${query}`, () => api.customers(shop.id, query), 10_000);
  useEffect(() => {
    if (refresh) reload();
  }, [refresh, reload]);

  const current = text === settled ? data : undefined;
  const customers = data ?? (error ? undefined : previous);
  const open = (value: string) => void navigate(sectionUrl(shop.slug, 'customer'), { state: { phone: value, list: visit } });
  const submit = () => {
    const typed = readSearch(text).phone;
    if (typed) open(typed);
    else if (query && current?.length === 1) open(current[0]!.phone);
  };

  return (
    <>
      <h2 className="sr-only" ref={arrivalFocus}>Caja</h2>
      <div className="stack">
        <form role="search" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <Field label="Nombre o teléfono del cliente">
            {(p) => <div className="search"><Icon name="search" /><input {...p} type="search" enterKeyHint="search" maxLength={40} placeholder="Ej. Martina o 11 5555 1234" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} /></div>}
          </Field>
        </form>
        <div className={current ? '' : 'stale'} aria-busy={!current}>
          {!customers && (error ? <Failure error={error} retry={reload} /> : <Loading />)}
          {customers && customers.length > 0 && <Rows shop={shop} customers={customers} visit={visit} selected={selected} />}
          {current?.length === 0 && (
            phone ? (
              <Empty title="No está en el club">
                {shop.status === 'active'
                  ? <button className="btn" type="button" onClick={() => open(phone)}>Anotar a {formatPhone(phone)}</button>
                  : 'Cuando la barbería se reactive lo vas a poder anotar.'}
              </Empty>
            ) : (
              <Empty title={query ? 'No encontramos a nadie' : 'Todavía no hay clientes'}>
                {query ? 'Para anotar a alguien nuevo' : 'Para anotar al primero'}, escribí su teléfono completo, con código de área.
              </Empty>
            )
          )}
          {current && <p className="sr-only" role="status">{query && plural(current.length, 'resultado', 'resultados')}</p>}
        </div>
      </div>
    </>
  );
}
