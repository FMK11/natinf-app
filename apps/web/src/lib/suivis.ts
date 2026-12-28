import { parseRefs } from "./articles.ts";

/** Changement officiel touchant une infraction gardée dans une liste, un dossier ou, pour l'administrateur, un mémento. */
export interface AlerteListe { cle: string; n: number; type: "suppression" | "modification" | "article"; quoi: string; ou: string[]; admin: boolean }

export function trier(suivis: Map<number, { ou: string[]; admin: boolean }>, base: { get(n: number): { definition: string; repression: string } | undefined }, changements: { publieLe: string; changes: { n: number; type: string; champs?: string[] }[] }, recents: Record<string, string>, aujourdhui: string): AlerteListe[] {
  const out: AlerteListe[] = [];
  const dit = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).replace(/^1 /, "1er ");
  for (const c of changements.changes) {
    const s = suivis.get(c.n);
    if (!s || (c.type !== "suppression" && c.type !== "modification")) continue;
    out.push({ cle: `${c.n}:${changements.publieLe}`, n: c.n, type: c.type, quoi: c.type === "suppression" ? "Retirée de la liste officielle, ne plus utiliser ce code" : `Modifiée dans la liste officielle${c.champs?.length ? ` : ${c.champs.join(", ")}` : ""}`, ...s });
  }
  for (const [n, s] of suivis) {
    const f = base.get(n);
    if (!f) continue;
    for (const a of new Map([...parseRefs(f.definition), ...parseRefs(f.repression)].map((x) => [x.key, x])).values()) {
      const d = recents[a.key];
      if (d) out.push({ cle: `${n}:${a.key}:${d}`, n, type: "article", quoi: `Article ${a.numero}, ${a.codeName.toLowerCase()} : ${d > aujourdhui ? "nouvelle version prévue le" : "nouvelle version depuis le"} ${dit(d)}`, ...s });
    }
  }
  return out;
}
