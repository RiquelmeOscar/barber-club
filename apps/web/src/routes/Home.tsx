import { lazy, Suspense } from 'react';
import { Link, Navigate } from 'react-router';
import { Chevron, IconBox } from '../components/Icon.tsx';
import { SignInForm } from '../components/SignInForm.tsx';
import { Failure, Hero, Loading } from '../components/ui.tsx';
import { api, useSession } from '../lib/backend.ts';
import { onlyPlace } from '../lib/entry.ts';
import { DEMO, SHOW_TEST_PROFILES } from '../lib/env.ts';
import { ROLE_LABEL } from '../lib/format.ts';
import { useData } from '../lib/hooks.ts';

// Only the demo needs it: the real home page does not download the guide or the QR code.
const DemoGuide = lazy(() => import('../components/DemoGuide.tsx'));

/** For whoever has several places to go. With only one, it opens by itself. */
function MyShops() {
  const { data, error, reload } = useData('me', api.me);
  if (!data) return error ? <Failure error={error} retry={reload} /> : <Loading />;
  const only = onlyPlace(data);
  if (only) return <Navigate to={only} replace />;
  const places = data.shops.length > 0 || data.is_admin;
  return (
    <>
      <h2>{places ? '¿A dónde vas?' : 'Todavía no estás en ninguna barbería'}</h2>
      {places ? (
        <ul className="menu">
          {data.shops.map((s) => (
            <li key={s.slug}>
              <Link to={`/panel/${s.slug}`}>
                <IconBox name="shop" />
                <span className="grow"><b>{s.name}</b><span className="muted small block">{ROLE_LABEL[s.role]}{s.status === 'paused' && ' · En pausa'}</span></span>
                <Chevron />
              </Link>
            </li>
          ))}
          {data.is_admin && <li><Link to="/admin"><IconBox name="team" /><span className="grow"><b>Plataforma</b><span className="muted small block">Administrador</span></span><Chevron /></Link></li>}
        </ul>
      ) : <p>Pedile al dueño que te invite con este email.</p>}
      <p className="muted small break">Entraste como {data.email}</p>
      <button className="btn ghost" type="button" onClick={() => void api.signOut()}>Cerrar sesión</button>
    </>
  );
}

export default function Home() {
  const token = useSession();
  return (
    <>
      <Hero photo="lamps" eyebrow="Puntos de fidelidad" title="Barber Club" narrow>
        {!token && <p>Cada corte suma puntos. Cada amigo que traés también. La barbería elige el premio.</p>}
      </Hero>
      <main className="wrap">
        {token ? <section className="screen"><MyShops key={token} /></section> : SHOW_TEST_PROFILES ? (
          <>
            {DEMO && <p className="note small">Esta es una demostración con datos de ejemplo. Lo que cambies queda guardado solo en este navegador.</p>}
            <section className="panel" aria-labelledby="enter-title">
              <h2 id="enter-title">Entrar</h2>
              <p className="small">Escribí el email del perfil que elijas abajo. Para el cliente, abrí su página.</p>
              <SignInForm />
            </section>
            <Suspense fallback={<Loading />}><DemoGuide /></Suspense>
          </>
        ) : (
          <>
            <section className="panel">
              <h2>¿Sos cliente?</h2>
              <p>Escaneá el QR que está en tu barbería y mirá tus puntos con tu teléfono.</p>
            </section>
            <section className="panel">
              <h2>¿Trabajás en una barbería?</h2>
              <p>Entrá para anotar clientes, sumar cortes y canjear premios.</p>
              <Link className="btn big" to="/login">Acceso del equipo</Link>
            </section>
          </>
        )}
        <p className="small"><Link to="/privacidad">Política de privacidad</Link></p>
      </main>
    </>
  );
}
