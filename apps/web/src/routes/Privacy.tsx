import { Link } from 'react-router';
import { Hero } from '../components/ui.tsx';

export default function Privacy() {
  return (
    <>
      <Hero photo="wall" eyebrow="Barber Club" title="Política de privacidad" narrow />
      <main className="wrap">
        <p className="note"><b>Borrador sujeto a revisión profesional.</b> Este texto todavía no fue validado por un abogado.</p>
        <article className="panel">
          <h2>Qué datos guardamos</h2>
          <p>Tu nombre de pila, tu teléfono, los movimientos de puntos y los turnos de la barbería donde te anotaste. No pedimos apellido, email ni documento.</p>
          <h3>Para qué los usamos</h3>
          <p>Para identificarte en el club de puntos, sumarte los cortes, entregarte los premios y guardarte los turnos. Solo vas a recibir mensajes si lo aceptaste aparte.</p>
          <h3>Quién los ve</h3>
          <p>El equipo de la barbería donde te anotaste. Las otras barberías no los ven. Quien escriba tu número en la página de tu barbería puede ver tu nombre de pila, tus puntos y tus últimos movimientos; por eso limitamos la cantidad de consultas. Tus turnos no se ven así: solo aparecen en el celular desde el que los pediste.</p>
          <h3>Qué queda en tu celular</h3>
          <p>El último teléfono que consultaste, para no escribirlo de nuevo, y una clave por cada turno que pediste, para mostrarte la respuesta. Podés borrar todo desde la misma pantalla.</p>
          <h3>Cómo pedir la baja</h3>
          <p>Decíselo al dueño de tu barbería. Borramos tu nombre y tu teléfono y cancelamos tus turnos; los movimientos quedan sin ningún dato tuyo.</p>
        </article>
        <p><Link to="/">Volver al inicio</Link></p>
      </main>
    </>
  );
}
