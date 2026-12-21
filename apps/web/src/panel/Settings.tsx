import { useNavigate } from 'react-router';
import { useToast } from '../components/toast.ts';
import { ConfirmButton } from '../components/ui.tsx';
import { arrivalFocus } from '../lib/focus.ts';
import { api } from '../lib/backend.ts';
import { useAction } from '../lib/hooks.ts';
import type { Panel } from '../lib/types.ts';
import { SETTINGS_PARTS } from './fields.tsx';
import { SECTIONS, sectionUrl, type SettingsSection } from './sections.ts';
import { UnsavedGuard } from './UnsavedGuard.tsx';
import { useSaveSettings } from './useSaveSettings.ts';

/** One short screen for one part of the settings. Saving goes back to Mi local, where the new value shows. */
export function SettingsScreen({ shop, section, reload }: { shop: Panel; section: SettingsSection; reload: () => void }) {
  const navigate = useNavigate();
  const toast = useToast();
  const { keys, Fields } = SETTINGS_PARTS[section];
  const { draft, setDraft, dirty, problem, busy, save } = useSaveSettings(shop, keys);

  const submit = async () => {
    if (!(await save())) return;
    toast('Cambios guardados');
    reload();
    void navigate(sectionUrl(shop.slug, 'local'), { replace: true });
  };

  return (
    <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <h2 ref={arrivalFocus}>{SECTIONS[section].label}</h2>
      <Fields draft={draft} setDraft={setDraft} />
      <div className="actionbar">
        {problem ? <p className="error" role="alert">{problem}</p> : dirty && <p className="small">Tenés cambios sin guardar.</p>}
        <button className="btn big" disabled={busy}>Guardar</button>
      </div>
      <UnsavedGuard dirty={dirty} />
    </form>
  );
}

export function PauseScreen({ shop, reload }: { shop: Panel; reload: () => void }) {
  const toast = useToast();
  const { busy, run } = useAction();
  const setStatus = async (status: 'active' | 'paused') => {
    if (!(await run(`status:${status}`, async () => (await api.setStatus(shop.id, status), true)))) return;
    toast(status === 'paused' ? 'Barbería en pausa' : 'Barbería activa de nuevo');
    reload();
  };
  return (
    <>
      <h2 ref={arrivalFocus}>{SECTIONS.pause.label}</h2>
      {shop.platform_hold ? <p>La pausa la puso Barber Club. Escribinos para reactivarla.</p>
        : shop.status === 'paused' ? <button className="btn" type="button" disabled={busy} onClick={() => void setStatus('active')}>Reactivar</button>
        : (
          <>
            <p>Los clientes siguen viendo sus puntos, pero el equipo no puede registrar movimientos.</p>
            <ConfirmButton danger disabled={busy} confirmText="Sí, pausar" onConfirm={() => void setStatus('paused')}>Pausar la barbería</ConfirmButton>
          </>
        )}
    </>
  );
}
