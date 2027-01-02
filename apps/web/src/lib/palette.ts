import { plat } from "./glossaire.ts";

/** Titres dont chaque mot cherché commence un mot, sans tenir compte des accents. Ceux qui débutent par la recherche passent devant. */
export function parTitre<T>(items: readonly T[], titre: (x: T) => string, q: string, max: number): T[] {
  const r = plat(q).trim(), mots = r.split(/[^a-z0-9]+/).filter(Boolean);
  if (r.length < 2 || !mots.length) return [];
  return items.map((x) => ({ x, t: plat(titre(x)) }))
    .filter(({ t }) => { const l = t.split(/[^a-z0-9]+/); return mots.every((m) => l.some((w) => w.startsWith(m))); })
    .sort((a, b) => Number(b.t.startsWith(r)) - Number(a.t.startsWith(r)))
    .slice(0, max).map(({ x }) => x);
}
