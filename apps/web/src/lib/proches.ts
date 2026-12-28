import { parseRefs } from "./articles.ts";
import type { Row } from "./types.ts";

/*
 * Rapprochements calculés sur la liste officielle, sans liste tenue à la main.
 * À ne pas confondre : même article de définition, libellé voisin (autre véhicule, autre circonstance, autre auteur).
 * Proches : libellés qui partagent les mots les plus rares.
 */
const VIDES = new Set("DE DU DES LA LE LES UN UNE ET OU AU AUX EN SUR PAR SA SON SES NE PAS D L A AVEC SANS POUR DANS QUI QUE CE SE EST PLUS MOINS".split(" "));
export const mots = (s: string) => [...new Set(s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().split(/[^A-Z0-9]+/).filter((m) => m.length > 1 && !VIDES.has(m)).map((m) => (m.length > 4 ? m.replace(/[SX]$/, "") : m)))];

export interface Voisin { r: Row; /** Mots de ce libellé absents de la fiche ouverte : ce qui les distingue */ differe: string[] }
interface Index { mots: string[][]; parMot: Map<string, number[]>; parArticle: Map<string, number[]>; norme: number[]; poids: (m: string) => number }

let memo: { rows: Row[]; index: Index } | null = null;
function indexer(rows: Row[]): Index {
  if (memo?.rows === rows) return memo.index;
  const listes = rows.map((r) => mots(r[3])), parMot = new Map<string, number[]>(), parArticle = new Map<string, number[]>();
  const ranger = (m: Map<string, number[]>, k: string, i: number) => { const l = m.get(k); if (l) l.push(i); else m.set(k, [i]); };
  listes.forEach((l, i) => l.forEach((m) => ranger(parMot, m, i)));
  rows.forEach((r, i) => { const a = parseRefs(r[4])[0]; if (a?.code) ranger(parArticle, a.key, i); });
  const poids = (m: string) => Math.log(rows.length / (parMot.get(m)?.length ?? rows.length));
  const norme = listes.map((l) => Math.sqrt(l.reduce((s, m) => s + poids(m) ** 2, 0)) || 1);
  memo = { rows, index: { mots: listes, parMot, parArticle, norme, poids } };
  return memo.index;
}

/** Récidive, tentative et complicité doublent presque chaque code : jamais proposées comme voisines d'une infraction simple. */
const DERIVEE = /^(RECIDIVE|TENTATIVE|COMPLICITE)/;

export function voisins(rows: Row[], n: number): { confondre: Voisin[]; proches: Voisin[] } {
  const i = rows.findIndex((r) => r[0] === n);
  if (i < 0) return { confondre: [], proches: [] };
  const x = indexer(rows), miens = new Set(x.mots[i]), derivee = DERIVEE.test(rows[i][3]);
  const scores = new Map<number, number>();
  for (const m of miens) for (const j of x.parMot.get(m)!) scores.set(j, (scores.get(j) ?? 0) + x.poids(m) ** 2);
  const sim = (j: number) => (scores.get(j) ?? 0) / (x.norme[i] * x.norme[j]);
  const garder = (j: number) => j !== i && rows[j][3] !== rows[i][3] && DERIVEE.test(rows[j][3]) === derivee;
  const voisin = (j: number): Voisin => ({ r: rows[j], differe: x.mots[j].filter((m) => !miens.has(m)) });
  const article = parseRefs(rows[i][4])[0];
  const confondre = ((article?.code && x.parArticle.get(article.key)) || []).filter((j) => garder(j) && sim(j) >= 0.25).sort((a, b) => sim(b) - sim(a)).slice(0, 5);
  const deja = new Set(confondre);
  const proches = [...scores.keys()].filter((j) => garder(j) && !deja.has(j) && sim(j) >= 0.36).sort((a, b) => sim(b) - sim(a)).slice(0, 6);
  return { confondre: confondre.map(voisin), proches: proches.map(voisin) };
}
