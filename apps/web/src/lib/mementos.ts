import { useEffect, useState } from "react";
import { MEMENTOS, type Memento } from "@/data/contenus";
import { lireMementos } from "./compte";

const CLE = "natinf:mementos";
const valide = (x: unknown): x is Memento[] => Array.isArray(x) && x.every((m) => typeof m?.id === "string" && typeof m.title === "string" && Array.isArray(m.natinfs));

function gardes(): Memento[] | null {
  try { const x: unknown = JSON.parse(localStorage.getItem(CLE) ?? "null"); return valide(x) ? x : null; } catch { return null; }
}

/**
 * Mémentos tenus par l'administrateur, gardés sur l'appareil pour le hors-ligne.
 * Sans base, ou tant que mementos.sql n'y est pas, l'app montre ceux de `contenus.ts`.
 */
export function useMementos() {
  const [items, setItems] = useState(() => gardes() ?? MEMENTOS);
  const [charge, setCharge] = useState(false);
  useEffect(() => {
    let on = true;
    lireMementos().then((x) => {
      if (!x) return;
      try { localStorage.setItem(CLE, JSON.stringify(x)); } catch { /* stockage plein : l'app reste utilisable en ligne */ }
      if (on) setItems(x);
    }).catch(() => undefined).finally(() => on && setCharge(true));
    return () => { on = false; };
  }, []);
  return { items, charge };
}

export const identifiant = (titre: string, pris: string[]) => {
  const base = titre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50).replace(/^-|-$/g, "") || "memento";
  let id = base;
  for (let k = 2; pris.includes(id); k++) id = `${base}-${k}`;
  return id;
};
