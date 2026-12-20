import { settingsSchema, type Settings } from '@barber/shared';
import { useState } from 'react';
import { api } from '../lib/backend.ts';
import { useAction } from '../lib/hooks.ts';
import type { Panel } from '../lib/types.ts';
import { toDraft } from './fields.tsx';

/** Edits a part of the settings. Only `keys` are checked and sent: the rest stays as it is in the database. */
export function useSaveSettings(shop: Panel, keys: readonly (keyof Settings)[]) {
  const [draft, setDraft] = useState(() => toDraft(shop));
  const [saved, setSaved] = useState(draft);
  const [problem, setProblem] = useState('');
  const { busy, run } = useAction();

  /** Saves and refreshes the draft with what the server stored. Resolves to false if it was rejected. */
  const save = async (): Promise<boolean> => {
    const parsed = settingsSchema.partial().safeParse(Object.fromEntries(keys.map((k) => [k, draft[k]])));
    if (!parsed.success) {
      setProblem(parsed.error.issues[0]?.message ?? 'Revisá los datos.');
      return false;
    }
    setProblem('');
    const stored = await run(
      'settings',
      async () => {
        await api.saveSettings(shop.id, parsed.data);
        return api.panel(shop.slug);
      },
      (error) => setProblem(error.userMessage),
    );
    if (!stored) return false;
    const next = toDraft(stored);
    setDraft(next);
    setSaved(next);
    return true;
  };
  return { draft, setDraft, dirty: draft !== saved, problem, busy, run, save };
}
