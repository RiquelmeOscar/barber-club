import { useState } from 'react';
import { EVENT_ICON, IconBox } from '../components/Icon.tsx';
import { useToast } from '../components/toast.ts';
import { Empty, Failure, Loading, ReasonForm } from '../components/ui.tsx';
import { arrivalFocus } from '../lib/focus.ts';
import { api } from '../lib/backend.ts';
import { dateTime, EVENT_LABEL, signed } from '../lib/format.ts';
import { useAction, useData } from '../lib/hooks.ts';
import type { Activity, Panel } from '../lib/types.ts';

const detail = (e: Activity) => (e.type === 'referral' ? e.referred_name : e.note);

export function ActivityTab({ shop }: { shop: Panel }) {
  const toast = useToast();
  const { busy, run } = useAction();
  const { data, error, reload } = useData(`activity:${shop.id}`, () => api.activity(shop.id), 5_000);
  const [voiding, setVoiding] = useState<string | null>(null);
  if (!data) return error ? <Failure error={error} retry={reload} /> : <Loading />;

  const undo = async (event: Activity, reason: string) => {
    const res = await run(`void:${event.id}:${reason}`, (key) => api.voidEvent(event.id, reason, key));
    if (!res) return;
    setVoiding(null);
    toast(`Anulado. ${res.customer.first_name} quedó con ${res.customer.balance} pts`);
    reload();
  };

  return (
    <>
      <h2 ref={arrivalFocus}>Actividad reciente</h2>
      {error && <p className="note">{error.userMessage}</p>}
      {!data.length && <Empty title="Sin movimientos" level={3}>Acá vas a ver cada corte, canje y ajuste.</Empty>}
      {data.length > 0 && <ul className="list panel">
        {data.map((e) => (
          <li key={e.id} className={`wraps ${e.voided ? 'voided' : ''}`}>
            <IconBox name={EVENT_ICON[e.type]} />
            <div className="grow">
              <b>{e.customer_name ?? 'Cliente'}</b> · {EVENT_LABEL[e.type]}{detail(e) && `: ${detail(e)}`}
              <div className="muted small">{dateTime(e.created_at, shop.timezone)} · {e.actor_name}{e.voided && ' · Anulado'}</div>
            </div>
            <div className="amount shrink">
              <b className={`num ${e.points > 0 ? 'pos' : 'neg'}`}>{signed(e.points)}</b>
              {shop.role === 'owner' && shop.status === 'active' && e.type !== 'void' && !e.voided && e.customer_name && voiding !== e.id && (
                <button className="linkbtn small" type="button" onClick={() => setVoiding(e.id)} aria-label={`Anular ${EVENT_LABEL[e.type]} de ${e.customer_name}`}>Anular</button>
              )}
            </div>
            {voiding === e.id && <ReasonForm label="Motivo de la anulación" submit="Anular" busy={busy} onSubmit={(why) => void undo(e, why)} onCancel={() => setVoiding(null)} />}
          </li>
        ))}
      </ul>}
    </>
  );
}
