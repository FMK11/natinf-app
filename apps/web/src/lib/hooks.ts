import { useEffect, useState } from "react";
import { getBase, type Base } from "./data";

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): { data?: T; error?: string; loading: boolean; reload: () => void } {
  const [state, set] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let on = true;
    set((s) => ({ ...s, error: undefined, loading: true }));
    fn().then((data) => on && set({ data, loading: false }))
      .catch((e: unknown) => on && set({ error: e instanceof TypeError ? "Données indisponibles sans réseau. Reconnectez-vous, puis réessayez." : e instanceof Error ? e.message : String(e), loading: false }));
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}

export const useBase = () => useAsync<Base>(getBase, []);

export function useEnLigne() {
  const [on, set] = useState(navigator.onLine);
  useEffect(() => {
    const f = () => set(navigator.onLine);
    addEventListener("online", f); addEventListener("offline", f);
    return () => { removeEventListener("online", f); removeEventListener("offline", f); };
  }, []);
  return on;
}
