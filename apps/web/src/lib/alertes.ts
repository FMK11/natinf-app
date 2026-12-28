import { useSyncExternalStore } from "react";
import { jourLocal, lister } from "./carnet";
import { active } from "./gav";
import { dateFr, getBase, getChangements, getRecents } from "./data";
import { getUserLists } from "./lists";
import { plusJours } from "./calculs";
import { trier, type AlerteListe } from "./suivis";
import type { Memento } from "@/data/contenus";

const VUES = "natinf-alertes-vues";
let alertes: AlerteListe[] = [];
const subs = new Set<() => void>();
const poser = (a: AlerteListe[]) => {
  alertes = a; subs.forEach((f) => f());
  const n = navigator as { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  void (a.length ? n.setAppBadge?.(a.length) : n.clearAppBadge?.())?.catch(() => undefined);
};
export const useAlertes = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => alertes);
const vues = (): string[] => { try { const v: unknown = JSON.parse(localStorage.getItem(VUES) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; } };

/** `mementos` et `listes` : sélections publiques, suivies pour l'administrateur seulement. */
export async function verifierListes(mementos: Memento[] = [], listes: Memento[] = []) {
  const suivis = new Map<number, { ou: string[]; admin: boolean }>();
  const suivre = (natinfs: number[], ou: string, admin = false) => { for (const n of natinfs) { const s = suivis.get(n) ?? { ou: [], admin: true }; suivis.set(n, { ou: [...s.ou, ou], admin: s.admin && admin }); } };
  for (const l of await getUserLists()) suivre(l.natinfs, l.name);
  for (const d of await lister("dossier")) suivre([...new Set(d.fiches.flatMap((f) => f.natinfs))], `Dossier du ${dateFr(d.date)}`);
  for (const g of (await lister("gav")).filter(active)) suivre(g.natinfs, `Garde à vue, personne ${g.rang}`);
  for (const m of mementos) suivre(m.natinfs, `Mémento ${m.title}`, true);
  for (const m of listes) suivre(m.natinfs, `Liste commune ${m.title}`, true);
  const [base, changements, recents] = await Promise.all([getBase(), getChangements(), getRecents()]);
  const lues = new Set(vues()), jour = jourLocal(), limite = plusJours(jour, -120);
  poser(trier(suivis, base, changements, Object.fromEntries(Object.entries(recents).filter(([, d]) => d >= limite)), jour).filter((a) => !lues.has(a.cle)));
}
export function marquerLues(cles: string[]) {
  localStorage.setItem(VUES, JSON.stringify([...new Set([...vues(), ...cles])].slice(-2000)));
  poser(alertes.filter((a) => !cles.includes(a.cle)));
}
