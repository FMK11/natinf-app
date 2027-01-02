import { useSyncExternalStore } from "react";

/** Dernières fiches ouvertes, la plus récente d'abord. Gardées sur l'appareil seulement. */
export const MAX_RECENTES = 10;
const CLE = "natinf-recentes";

export const avec = (l: number[], n: number) => [n, ...l.filter((x) => x !== n)].slice(0, MAX_RECENTES);
export function decoder(brut: string | null): number[] {
  try { const x: unknown = JSON.parse(brut ?? "[]"); return Array.isArray(x) ? [...new Set(x.filter((n): n is number => Number.isInteger(n) && n > 0))].slice(0, MAX_RECENTES) : []; } catch { return []; }
}

let liste: number[] | undefined;
const subs = new Set<() => void>();
const lire = () => (liste ??= decoder(localStorage.getItem(CLE)));
function poser(l: number[]) {
  liste = l;
  try { if (l.length) localStorage.setItem(CLE, JSON.stringify(l)); else localStorage.removeItem(CLE); } catch { /* stockage plein : gardées jusqu'à la fermeture */ }
  subs.forEach((f) => f());
}
export const ajouterRecente = (n: number) => { if (lire()[0] !== n) poser(avec(lire(), n)); };
export const effacerRecentes = () => poser([]);

// Une autre fenêtre de l'app a ajouté ou effacé des fiches
if (typeof window !== "undefined") addEventListener("storage", (e) => { if (e.key === CLE || e.key === null) { liste = undefined; subs.forEach((f) => f()); } });
export const useRecentes = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, lire);
