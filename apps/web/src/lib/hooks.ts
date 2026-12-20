import type { AppError } from '@barber/shared';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useToast } from '../components/toast.ts';
import { toAppError } from './backend.ts';

interface Loaded<T> {
  key: string;
  data?: T;
  error?: AppError;
}

/**
 * Loads data for `key`. Keeps the last good data on screen while refreshing or if a refresh fails.
 * `previous` is what another key left, to avoid a blank screen while the new one loads.
 */
export function useData<T>(key: string, load: () => Promise<T>, pollMs?: number) {
  const [state, setState] = useState<Loaded<T>>({ key });
  const [version, setVersion] = useState(0);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });
  useEffect(() => {
    let alive = true;
    const go = () =>
      loader.current().then(
        (data) => alive && setState({ key, data }),
        (error: unknown) =>
          alive && setState((prev) => ({ key, data: prev.key === key ? prev.data : undefined, error: toAppError(error) })),
      );
    void go();
    const timer = pollMs && setInterval(() => document.visibilityState === 'visible' && void go(), pollMs);
    return () => {
      alive = false;
      if (timer) clearInterval(timer);
    };
  }, [key, version, pollMs]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const current: Loaded<T> = state.key === key ? state : { key };
  return { data: current.data, error: current.error, previous: state.data, reload };
}

/** Follows a media query. Only for what CSS cannot decide, like which screens are mounted. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const media = matchMedia(query);
      media.addEventListener('change', notify);
      return () => media.removeEventListener('change', notify);
    },
    () => matchMedia(query).matches,
  );
}

/**
 * Runs one write at a time. Each attempt has its own idempotency key; if the network fails the same
 * key is reused on the next try, so an operation that did reach the server is not repeated.
 */
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const pending = useRef(new Map<string, string>());

  const run = useCallback(
    async <T>(
      attempt: string,
      action: (key: string) => Promise<T>,
      onError?: (error: AppError) => void,
    ): Promise<T | undefined> => {
      if (lock.current) return undefined;
      lock.current = true;
      setBusy(true);
      const key = pending.current.get(attempt) ?? crypto.randomUUID();
      pending.current.set(attempt, key);
      try {
        const result = await action(key);
        pending.current.delete(attempt);
        return result;
      } catch (caught) {
        const error = toAppError(caught);
        if (error.code !== 'OFFLINE' && error.code !== 'UNEXPECTED') pending.current.delete(attempt);
        if (onError) onError(error);
        else toast(error.userMessage, 'error');
        return undefined;
      } finally {
        lock.current = false;
        setBusy(false);
      }
    },
    [toast],
  );
  return { busy, run };
}
