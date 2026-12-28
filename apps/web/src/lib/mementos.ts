import { useEffect, useState } from "react";
import { MEMENTOS, type Memento } from "@/data/contenus";
import { lireSelections, type Selection } from "./compte";

const valide = (x: unknown): x is Memento[] => Array.isArray(x) && x.every((m) => typeof m?.id === "string" && typeof m.title === "string" && Array.isArray(m.natinfs));

function gardes(table: Selection): Memento[] | null {
  try { const x: unknown = JSON.parse(localStorage.getItem(`natinf:${table}`) ?? "null"); return valide(x) ? x : null; } catch { return null; }
}

/**
 * Mémentos tenus par l'administrateur, gardés sur l'appareil pour le hors-ligne.
 * Sans base, ou tant que mementos.sql n'y est pas, l'app montre ceux de `contenus.ts`.
 */
export const useMementos = () => useSelections("mementos", MEMENTOS);
const AUCUNE: Memento[] = [];
/** Listes communes, tenues par l'administrateur. Les listes personnelles sont dans lists.ts. */
export const useListesCommunes = () => useSelections("listes", AUCUNE);

function useSelections(table: Selection, defaut: Memento[]) {
  const [items, setItems] = useState(() => gardes(table) ?? defaut);
  const [charge, setCharge] = useState(false);
  useEffect(() => {
    let on = true;
    lireSelections(table).then((x) => {
      if (!x) return;
      try { localStorage.setItem(`natinf:${table}`, JSON.stringify(x)); } catch { /* stockage plein : l'app reste utilisable en ligne */ }
      if (on) setItems(x);
    }).catch(() => undefined).finally(() => on && setCharge(true));
    return () => { on = false; };
  }, [table]);
  return { items, charge };
}

export const identifiant = (titre: string, pris: string[]) => {
  const base = titre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50).replace(/^-|-$/g, "") || "memento";
  let id = base;
  for (let k = 2; pris.includes(id); k++) id = `${base}-${k}`;
  return id;
};
