import qrcode from 'qrcode-generator';
import { Link } from 'react-router';
import { DEMO_GUIDE, guideQrUrl, type GuideProfile } from '../lib/demo-guide.ts';
import { appUrl, DEMO } from '../lib/env.ts';
import { useToast } from './toast.ts';

function qrImage(url: string): string {
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  return qr.createDataURL(5, 2);
}

/** The data to type, shown as text: whoever tests learns the real way in. Copying only saves typing. */
function Credential({ value, what }: { value: string; what: string }) {
  const toast = useToast();
  const copy = () => {
    void navigator.clipboard?.writeText(value).then(
      () => toast(`${what} copiado`),
      () => toast('No se pudo copiar. Escribilo a mano.', 'error'),
    );
  };
  return (
    <div className="credential">
      <code className="break">{value}</code>
      <button className="btn ghost" type="button" onClick={copy} aria-label={`Copiar ${value}`}>Copiar</button>
    </div>
  );
}

function Profile({ p, toLogin }: { p: GuideProfile; toLogin: boolean }) {
  return (
    <article className="guide-card">
      <h3>{p.title}{p.shop && <span className="muted"> · {p.shop}</span>}</h3>
      {p.enter.kind === 'email' ? (
        <>
          <p className="small">Entrá con este email, sin contraseña:</p>
          <Credential value={p.enter.email} what="Email" />
        </>
      ) : (
        <>
          <p className="small">Abrí la página del cliente y escribí uno de estos teléfonos:</p>
          <ul className="list">
            {p.enter.phones.map((c) => (
              <li key={c.phone}><span><b className="num">{c.phone}</b> <span className="muted">{c.name}</span></span></li>
            ))}
          </ul>
        </>
      )}
      <p className="small mt-2"><b>Probá:</b></p>
      <ul className="tries small">{p.tries.map((t) => <li key={t}>{t}</li>)}</ul>
      {p.note && <p className="muted small">{p.note}</p>}
      {p.enter.kind === 'email' && toLogin && <Link className="btn ghost" to="/login">Ir a Entrar</Link>}
      {p.enter.kind === 'phone' && <CustomerWay slug={p.enter.slug} shop={p.shop ?? ''} />}
    </article>
  );
}

/** The real way in for a customer is the QR: from a computer, it can be scanned with a phone. */
function CustomerWay({ slug, shop }: { slug: string; shop: string }) {
  const url = guideQrUrl(appUrl(''), slug);
  return (
    <>
      <Link className="btn ghost" to={`/b/${slug}`}>Abrir la página del cliente</Link>
      <div className="guide-qr">
        <img src={qrImage(url)} width="185" height="185" alt={`QR de la página del cliente de ${shop}`} />
        <p className="small">
          O escaneá este QR con tu celular, como haría un cliente en el local.
          {DEMO && ' En el celular la demo arranca con los datos de ejemplo: lo que cambies en esta computadora no se ve allá.'}
        </p>
      </div>
    </>
  );
}

/** Only in the demo: what to type for each profile and what to try there. */
export default function DemoGuide({ toLogin = true }: { toLogin?: boolean }) {
  const [owner, barber, customer, ...more] = DEMO_GUIDE;
  return (
    <section className="panel" aria-labelledby="guide-title">
      <h2 id="guide-title">Cómo probar la demo</h2>
      <p>
        Elegí un perfil, entrá con sus datos y probá lo que hace. Para cambiar de perfil, tocá <b>Cerrar sesión</b> en la franja «Demo» de arriba.
      </p>
      <div className="guide">
        {[owner!, barber!, customer!].map((p) => <Profile key={p.role} p={p} toLogin={toLogin} />)}
      </div>
      <details className="mt-3">
        <summary>Más perfiles</summary>
        {more.map((p) => <Profile key={p.role} p={p} toLogin={toLogin} />)}
        <article className="guide-card">
          <h3>Otra barbería · Barbería B</h3>
          <p className="small">Dueño <code>owner-b@example.test</code>, barbero <code>barber-b@example.test</code>. No tiene premios ni referidos.</p>
          <p className="small">Lucas también es cliente acá, con el mismo teléfono y otro saldo: los puntos no se mezclan entre barberías.</p>
        </article>
      </details>
    </section>
  );
}
