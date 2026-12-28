import { CODES, estLoi, parseRefs, shardOf, SHARDS, type ArticleRef } from "./articles";
import type { Alerte, Ancien, ChangesFile, CodesFile, DicoFile, NatinfFile, Nature, Row, Texte, VeilleFile } from "./types";

export interface Infraction { natinf: number; nature: Nature; classe: number; qualification: string; definition: string; repression: string }

const BASE = `${import.meta.env.BASE_URL}data/`;
async function json<T>(path: string): Promise<T> {
  const res = await fetch(BASE + path);
  if (!res.ok) throw new Error(`Données indisponibles (${path}). Vérifiez la connexion puis réessayez.`);
  return res.json() as Promise<T>;
}

export const toInfraction = (r: Row): Infraction => ({ natinf: r[0], nature: r[1], classe: r[2], qualification: r[3], definition: r[4], repression: r[5] });
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

export interface Base {
  titre: string;
  publieLe: string;
  veille: VeilleFile;
  rows: Row[];
  get(n: number): Infraction | undefined;
  search(q: string, gravite?: Teinte, motifs?: string[]): Infraction[];
  alertes(usage: string): Alerte[];
}

const SYNONYMES: Record<string, string> = {
  ALCOOLEMIE: "ALCOOL", DROGUE: "STUPEFIANT", CANNABIS: "STUPEFIANT", PORTABLE: "TELEPHONE", MOBILE: "TELEPHONE",
  VOITURE: "VEHICULE", MOTO: "MOTOCYCLETTE", SCOOTER: "CYCLOMOTEUR", POUBELLE: "ORDURE", CAMBRIOLAGE: "VOL", INSULTE: "OUTRAGE",
};
const VIDES = new Set(["DE", "DU", "DES", "LA", "LE", "LES", "UN", "UNE", "ET", "OU", "AU", "AUX", "EN", "SUR", "PAR", "D", "L", "A"]);

function build(file: NatinfFile, veille: VeilleFile): Base {
  const rows = file.rows;
  const index = new Map(rows.map((r) => [r[0], r]));
  const mots = rows.map((r) => ` ${plain(r[3]).replace(/[^A-Z0-9,]+/g, " ")} `);
  // « ART.R.413-14 » et « r413-14 » deviennent tous deux « R413-14 »
  const arts = rows.map((r) => ` ${`${r[4]} ${r[5]}`.replace(/ART\./g, "").replace(/([LRDA])\./g, "$1").replace(/[,;]/g, " ")} `);
  const correspond = (i: number, m: string) =>
    m.startsWith("C.") ? arts[i].includes(`${m}`) : mots[i].includes(` ${m}`);

  return {
    titre: file.titre, publieLe: file.publieLe, veille, rows,
    get: (n) => { const r = index.get(n); return r && toInfraction(r); },
    alertes: (usage) => veille.alertes.filter((a) => a.usages.includes(usage) || (a.type === "natinf" && usage === `natinf:${a.ref}`)),
    search(q, gravite, motifs) {
      const brut = plain(q).trim();
      const numero = /^(?:NATINF\s*)?(\d{1,6})$/.exec(brut)?.[1];
      const article = /^(?:ART(?:ICLE)?\.?\s*)?([LRDA]\.?\s?\d[\d-]*|\d+-[\d-]+)$/.exec(brut)?.[1].replace(/[.\s]/g, "");
      const termes = brut.split(/[^A-Z0-9,]+/).filter((t) => t && !VIDES.has(t))
        .map((t) => { const s = t.length > 3 ? t.replace(/[SX]$/, "") : t; return SYNONYMES[t] ?? SYNONYMES[s] ?? s; });
      const out: { r: Row; s: number }[] = [];
      rows.forEach((r, i) => {
        if (gravite && teinte(r[1], r[2]) !== gravite) return;
        if (motifs?.length && !motifs.some((m) => correspond(i, m))) return;
        let s = 1;
        if (numero) {
          const n = String(r[0]);
          if (n !== numero && !n.startsWith(numero)) return;
          s = n === numero ? 100 : 10 - n.length;
        } else if (article) {
          if (arts[i].includes(` ${article} `)) s = 20;
          else if (arts[i].includes(` ${article}-`)) s = 10;
          else return;
          s -= r[3].length / 400;
        } else if (termes.length) {
          if (!termes.every((t) => mots[i].includes(` ${t}`))) return;
          s = 50 - r[3].length / 20 + (mots[i].startsWith(` ${termes[0]}`) ? 8 : 0) + (/C\.ROUTE|C\.PENAL/.test(r[4]) ? 4 : 0) - (/^ RECIDIVE/.test(mots[i]) ? 10 : 0);
        }
        out.push({ r, s });
      });
      if (brut) out.sort((a, b) => b.s - a.s);
      return out.map((o) => toInfraction(o.r));
    },
  };
}

let base: Promise<Base> | null = null;
/** La veille, toute petite, donne la date du fichier : la liste n'est retéléchargée que si elle a changé. */
export function getBase(): Promise<Base> {
  base ??= json<VeilleFile>("veille.json")
    .then(async (v) => build(await json<NatinfFile>(`natinf.json?v=${v.natinfPublieLe}`), v))
    .catch((e: unknown) => { base = null; throw e; });
  return base;
}

/** À la première visite, les données arrivent avant le service worker : on les redemande pour qu'il les garde. */
export async function garderHorsLigne() {
  const b = await getBase();
  await Promise.all([json("veille.json"), json(`natinf.json?v=${b.veille.natinfPublieLe}`), json("changements.json"), json("codes.json"), json("dictionnaire.json"), json("recents.json")]);
}

export const getChangements = () => json<ChangesFile>("changements.json");
/** Articles changés récemment ou bientôt : clé, puis date de la nouvelle version. */
export const getRecents = () => json<Record<string, string>>("recents.json");
export const getCodes = () => json<CodesFile>("codes.json");
export const getDictionnaire = () => json<DicoFile>("dictionnaire.json");

export interface ArticleTexte extends ArticleRef { texte?: Texte; url: string }
const lienArticle = (a: ArticleRef, t?: Texte) =>
  t?.id ? `https://www.legifrance.gouv.fr/${a.code ? "codes" : "loda"}/article_lc/${t.id}`
    : `https://www.legifrance.gouv.fr/search/all?tab_selection=all&searchField=ALL&query=${encodeURIComponent(`${a.codeName} article ${a.numero}`)}`;

async function getTexte(a: ArticleRef): Promise<ArticleTexte> {
  if (!a.code && !estLoi(a.key)) return { ...a, url: lienArticle(a) };
  const shard = await json<Record<string, Texte>>(`textes/${shardOf(a.key)}.json`).catch(() => ({}) as Record<string, Texte>);
  return { ...a, texte: shard[a.key], url: lienArticle(a, shard[a.key]) };
}
export const getTextes = (raw: string) => Promise.all(parseRefs(raw).map(getTexte));

/** Article tel qu'il était rédigé un jour donné. Sans version connue à cette date, `texte` est absent et le lien ouvre Légifrance au bon jour. */
export type ArticleAu = ArticleTexte & { ancien?: boolean };
export async function getTextesAu(raw: string, jour: string): Promise<ArticleAu[]> {
  return Promise.all((await getTextes(raw)).map(async (a): Promise<ArticleAu> => {
    if ((!a.code && !estLoi(a.key)) || (a.texte && a.texte.debut <= jour)) return a;
    const passe = (await json<Record<string, Ancien[]>>(`textes-anciens/${shardOf(a.key)}.json`))[a.key]?.find((v) => v.debut <= jour && jour < v.fin);
    return passe ? { ...a, texte: passe, ancien: true, url: `https://www.legifrance.gouv.fr/${a.code ? "codes" : "loda"}/article_lc/${passe.id}` }
      : { ...a, texte: undefined, ancien: true, url: a.texte ? `${a.url}/${jour}` : a.url };
  }));
}

const ARRETES_NOMS: Record<string, string> = { "ARRETE-RADARS": "Arrêté du 4 juin 2009, cinémomètres", "ARRETE-ETHYLOMETRES": "Arrêté du 8 juillet 2003, éthylomètres", "ARRETE-CT-LEGERS": "Arrêté du 18 juin 1991, contrôle technique", "ARRETE-CT-L": "Arrêté du 23 octobre 2023, contrôle technique" };
/** Textes d'après leur clé, ex. « C.ROUTE:L413-1 ». */
export const getTextesParCle = (cles: readonly string[]) => Promise.all(cles.map((key) => {
  const [code, numero] = key.split(":");
  return getTexte({ key, code, numero, codeName: CODES[code] ?? ARRETES_NOMS[code] ?? code });
}));

export async function telechargerTextes(progress: (pct: number) => void) {
  const todo = Array.from({ length: SHARDS }, (_, i) => i);
  let done = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let i = todo.shift(); i !== undefined; i = todo.shift()) {
      await json(`textes/${i}.json`);
      progress(Math.round((++done / SHARDS) * 100));
    }
  }));
  localStorage.setItem("natinf-textes", new Date().toISOString());
}

/** Couleur de gravité : contraventions 1 à 4, 5e classe, délit, crime. Sert aussi de filtre dans la recherche. */
export type Teinte = "c14" | "c5" | "delit" | "crime" | "autre";
export const teinte = (n: Nature, classe: number): Teinte => (n === "contravention" ? (classe === 5 ? "c5" : "c14") : n);

/** Sigle de nature : C1 à C5 contravention, D délit, K crime. */
export const sigle = (n: Nature, classe: number) => n === "contravention" ? `C${classe || ""}` : n === "delit" ? "D" : n === "crime" ? "K" : "A";

export const libelleNature = (n: Nature, classe: number) =>
  n === "contravention" ? !classe ? "Contravention" : `Contravention ${classe}${classe === 1 ? "re" : "e"} classe` : n === "delit" ? "Délit" : n === "crime" ? "Crime" : "Autre";

/** Une date seule est lue en UTC, sinon elle recule d'un jour aux Antilles et en Guyane. */
export const dateFr = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", ...(iso.length === 10 ? { timeZone: "UTC" } : {}) }).replace(/^1 /, "1er ");
