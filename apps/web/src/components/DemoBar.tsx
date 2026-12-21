import { SHOW_TEST_PROFILES } from '../lib/env.ts';

/**
 * Only in the demo: who you are and the one way out, always in sight, so a tester can switch
 * profiles without looking for a menu. It sits under the header, away from the thumb.
 */
export function DemoBar({ role, place, onExit }: { role: string; place: string; onExit: () => void }) {
  if (!SHOW_TEST_PROFILES) return null;
  return (
    <div className="demobar" role="region" aria-label="Demostración">
      <div className="demobar-in">
        <p className="break">Demo · <b>{role}</b> · {place}</p>
        <button className="btn ghost" type="button" onClick={onExit}>Cerrar sesión</button>
      </div>
    </div>
  );
}
