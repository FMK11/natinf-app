import { clear, createStore, entries } from "idb-keyval";
import { demander } from "@/components/dialogue";
import { jourLocal, lister } from "./carnet";
import { plusMois } from "./calculs";

/** Ce que l'app garde sur l'appareil et peut effacer sans rien perdre d'autre que du téléchargement. */
export type Lot = "ia" | "dictee" | "articles" | "redactions" | "droits";
export const LOTS: { id: Lot; nom: string; detail: string }[] = [
  { id: "ia", nom: "IA de recherche", detail: "À retélécharger à la prochaine recherche par faits" },
  { id: "dictee", nom: "Modèle de dictée", detail: "À retélécharger à la prochaine dictée" },
  { id: "articles", nom: "Articles de loi hors ligne", detail: "Ils se rechargent à l'ouverture d'une fiche, avec du réseau" },
  { id: "droits", nom: "Droits en langues étrangères", detail: "Ils se rechargent à la lecture, avec du réseau" },
  { id: "redactions", nom: "Rédactions copiées", detail: "Elles se recopient à l'ouverture d'une fiche, avec du réseau" },
];
const fiches = createStore("natinfo", "fiches");
const DRAPEAUX: Partial<Record<Lot, string>> = { ia: "natinf-ia", dictee: "natinf-dictee", articles: "natinf-textes" };
const lotDe = (url: string): Lot | undefined => /whisper/.test(url) ? "dictee" : /multilingual-e5|vecteurs\.bin/.test(url) ? "ia" : /\/data\/textes/.test(url) ? "articles" : /\/data\/droits\/.*\.pdf/.test(url) ? "droits" : undefined;

async function* fichiers() {
  for (const nom of ["transformers-cache", "natinf-data"]) {
    if (!(await caches.has(nom))) continue;
    const cache = await caches.open(nom);
    for (const req of await cache.keys()) { const lot = lotDe(req.url); if (lot) yield { cache, req, lot }; }
  }
}
export const octets = (o: number) => o >= 1e6 ? `${(o / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: o >= 1e7 ? 0 : 1 })} Mo` : o >= 1000 ? `${Math.round(o / 1000)} Ko` : `${o} o`;
export const poids = (v: unknown) => new Blob([JSON.stringify(v)]).size;

export async function mesurer(): Promise<{ lots: Record<Lot, number>; total?: number; quota?: number }> {
  const lots: Record<Lot, number> = { ia: 0, dictee: 0, articles: 0, redactions: 0, droits: 0 };
  if ("caches" in window) for await (const { cache, req, lot } of fichiers()) {
    const r = await cache.match(req, { ignoreVary: true });
    if (r) lots[lot] += (!r.headers.get("content-encoding") && Number(r.headers.get("content-length"))) || (await r.blob()).size;
  }
  lots.redactions = (await entries(fiches).catch(() => [])).reduce((s, [, v]) => s + poids(v), 0);
  const e = await navigator.storage?.estimate?.().catch(() => undefined);
  return { lots, total: e?.usage, quota: e?.quota };
}
export async function vider(lot: Lot) {
  if (lot === "redactions") return clear(fiches);
  for await (const f of fichiers()) if (f.lot === lot) await f.cache.delete(f.req, { ignoreVary: true });
  if (DRAPEAUX[lot]) localStorage.removeItem(DRAPEAUX[lot]);
}

const MENAGE = "natinf-menage", MOIS = 6;
export const ancienne = (date: string) => date < plusMois(jourLocal(), -MOIS);
/** Au plus une fois par mois, et seulement s'il y a de quoi libérer. */
export async function proposerMenage(ouvrir: () => void) {
  if (Date.now() - Number(localStorage.getItem(MENAGE) ?? 0) < 30 * 864e5) return;
  const e = await navigator.storage?.estimate?.().catch(() => undefined), vieilles = (await lister("astreinte")).filter((a) => ancienne(a.date)).length;
  const lourd = (e?.usage ?? 0) > 3.5e8 || (e?.quota ? (e.usage ?? 0) / e.quota > 0.7 : false);
  if ((!lourd && !vieilles) || document.querySelector("dialog[open]")) return;
  localStorage.setItem(MENAGE, String(Date.now()));
  const texte = [lourd && `NAT-INF occupe ${octets(e!.usage!)} sur cet appareil.`, vieilles && `${vieilles} journée${vieilles > 1 ? "s" : ""} d'astreinte ${vieilles > 1 ? "ont" : "a"} plus de ${MOIS} mois.`, "Vous choisissez ce qui part, rien n'est supprimé sans votre accord."].filter(Boolean).join("\n");
  if (await demander({ titre: "Faire de la place ?", texte, action: "Voir la liste", refus: "Plus tard" })) ouvrir();
}
