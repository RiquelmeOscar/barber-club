import DemoGuide from '../components/DemoGuide.tsx';
import { SignInForm } from '../components/SignInForm.tsx';
import { Hero } from '../components/ui.tsx';
import { SHOW_TEST_PROFILES } from '../lib/env.ts';

export default function Login() {
  return (
    <>
      <Hero photo="wall" eyebrow="Acceso del equipo" title="Entrar" narrow />
      <main className="wrap">
        <section className="panel"><SignInForm /></section>
        {SHOW_TEST_PROFILES && <DemoGuide />}
      </main>
    </>
  );
}
