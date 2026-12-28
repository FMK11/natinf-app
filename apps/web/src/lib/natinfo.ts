import { createStore, get, set } from "idb-keyval";

/**
 * Rédactions détaillées de natinfo.app, réutilisables librement avec mention de la source.
 * Leur règle : une fiche à la fois, 120 par heure, pas d'extraction en masse sans clé. L'app respecte cette règle :
 * chaque fiche ouverte est copiée sur l'appareil, relue hors ligne, et redemandée au bout de 30 jours.
 */
const ADRESSE = "https://natinfo.app/mcp";
const FRAICHEUR = 30 * 864e5;
const magasin = createStore("natinfo", "fiches");

export interface Modele { libelle: string; corps: string; faits: string[]; options: { cle: string; choix: string[] }[]; champs: string[] }
export interface Redaction {
  copieLe: number;
  modifieLe?: string;
  chefs: Modele[];
  materiel: string; moral: string; mesures: string; observations: string;
  complementaires: string[];
  controles: [string, string][];
  references: { titre: string; url: string }[];
}

const texte = (v: unknown) => (typeof v === "string" ? v.replace(/\r/g, "").trim() : "");
const liste = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const objet = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

/** Contenu venu d'un autre site : seuls les champs attendus sont gardés, en texte simple. */
export function lireFiche(brut: unknown, copieLe: number): Redaction {
  const f = objet(brut);
  return {
    copieLe, modifieLe: texte(f.last_edited).slice(0, 10) || undefined,
    chefs: liste(objet(f.chefs_prevention).chefs).map((x) => {
      const c = objet(x), corps = texte(c.corps_modele), faits = liste(c.faits).map(texte).filter(Boolean);
      const options = liste(c.options_inline).map((o) => ({ cle: texte(objet(o).cle), choix: liste(objet(o).choix).map(texte).filter(Boolean) })).filter((o) => o.cle && o.choix.length);
      const champs = [...new Set([corps, ...faits].flatMap((t) => [...t.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1])))];
      return { libelle: texte(c.libelle), corps, faits, options, champs };
    }).filter((c) => c.corps),
    materiel: texte(f.element_materiel), moral: texte(f.element_moral), mesures: texte(f.mesures_complementaires), observations: texte(f.observations),
    complementaires: liste(f.peines_complementaires).map(texte).filter(Boolean),
    controles: Object.entries(objet(f.controles_routiers)).map(([k, v]): [string, string] => [k, String(v ?? "").trim()]).filter(([, v]) => v),
    references: liste(f.references).map((r) => ({ titre: texte(objet(r).title), url: texte(objet(r).url) })).filter((r) => r.titre && /^https:\/\//.test(r.url)),
  };
}

/** Réponse MCP : du JSON seul, ou un flux d'événements dont une ligne « data: » porte le résultat. */
export function lireReponse(corps: string): unknown {
  const ligne = corps.trimStart().startsWith("{") ? corps : corps.split("\n").find((l) => l.startsWith("data:"))?.slice(5);
  const r = objet(objet(JSON.parse(ligne ?? "{}")).result), fiche = objet(r.structuredContent);
  const erreur = texte(fiche.error);
  if (r.isError || erreur || !fiche.numero) throw new Error(/quota/i.test(erreur) ? "quota" : "absente");
  return fiche;
}

async function demander(n: number): Promise<Redaction> {
  const res = await fetch(ADRESSE, {
    method: "POST", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(12_000),
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_natinf", arguments: { numero: String(n) } } }),
  });
  if (!res.ok) throw new Error(res.status === 429 ? "quota" : "réseau");
  const r = lireFiche(lireReponse(await res.text()), Date.now());
  await set(n, r, magasin).catch(() => {}); // mémoire pleine : la fiche s'affiche quand même
  return r;
}

const enCours = new Map<number, Promise<Redaction | undefined>>();
/** Copie locale d'abord. Ancienne : redemandée, et gardée si le site ne répond pas. `undefined` : pas de rédaction disponible. */
export function getRedaction(n: number): Promise<Redaction | undefined> {
  let p = enCours.get(n);
  if (!p) {
    p = (async () => {
      const copie = await get<Redaction>(n, magasin).catch(() => undefined);
      if (copie && Date.now() - copie.copieLe < FRAICHEUR) return copie;
      return demander(n).catch(() => copie);
    })().finally(() => enCours.delete(n));
    enCours.set(n, p);
  }
  return p;
}

/** Copie d'avance les fiches d'une liste, une toutes les deux secondes, 40 au plus par passage : loin sous la limite du site. */
let copie = false;
export async function copierListe(natinfs: number[]) {
  if (copie || !navigator.onLine) return;
  copie = true;
  try {
    let faites = 0;
    for (const n of natinfs) {
      if (faites >= 40) break;
      const c = await get<Redaction>(n, magasin).catch(() => undefined);
      if (c && Date.now() - c.copieLe < FRAICHEUR) continue;
      try { await demander(n); } catch (e) { if ((e as Error).message !== "absente") break; }
      faites++;
      await new Promise((ok) => setTimeout(ok, 2000));
    }
  } finally { copie = false; }
}
