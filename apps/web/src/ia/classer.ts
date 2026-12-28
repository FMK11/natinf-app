import { mots } from "../lib/proches.ts";
import type { Row } from "../lib/types.ts";
import { DIM } from "./modele.ts";
import { plat, reperes } from "./reperes.ts";

export interface Proposition { natinf: number; /** 0 à 100, relatif à cette recherche */ score: number; /** Phrase du récit la plus proche */ phrase: string; communs: string[] }

/** Mots courants et leur équivalent dans les libellés officiels. Sert au score des mots, pas au modèle. */
const EQUIVALENTS: [RegExp, string][] = [
  [/\b(gifl|frapp|cogn|coup de poing|coups? de pied|tabass|bouscul|gifle)/i, "violence"], [/\b(insult|trait[ée]s? de|injuri)/i, "outrage injure"],
  [/\bfeu( tricolore)? rouge|grill[ée]\w* (le|un) feu/i, "feu rouge"], [/\b(t[ée]l[ée]phone|portable|smartphone)/i, "telephone tenu main"],
  [/\b(cannabis|coca[ïi]ne|h[ée]ro[ïi]ne|drogue|shit|joint|r[ée]sine)/i, "stupefiant"], [/\b(ivre|alcoolis|imbib|[ée]thylotest)/i, "alcool ivresse"],
  [/\b(cambriol|effraction)/i, "vol effraction"], [/\b(poubelle|gravats|encombrants|d[ée]charge sauvage)/i, "depot ordure dechet"],
  [/\b(couteau|pistolet|fusil|matraque)/i, "arme"], [/\b(tag|graffiti)/i, "inscription degradation"],
  [/\bsans permis\b/i, "permis conduire sans etre titulaire"], [/\b(refus\w* de s'arr[êe]ter|pris la fuite)/i, "refus obtemperer fuite"],
];

/** Domaines particuliers : un libellé qui en relève est écarté si le récit n'en parle pas. */
const DOMAINES = ["NAVIRE|BATEAU|MARITIME|NAVIGA|PLAISANCE|PORTUAIRE|ABORDAGE", "AERONEF|AERODROME|AERIEN", "PECHE|SALMON|POISSON", "CHASSE|GIBIER|CYNEGET", "MINE\\b|MINIER|CARRIERE", "MILITAIRE|ARMEE", "PARC NATIONAL|PARC NATUREL|RESERVE NATURELLE",
  "DETENU|PENITENTIAIRE|EVASION", "ELECTOR|SCRUTIN|VOTE", "FERROVIAIRE|FERREE|TRAIN|TRAMWAY", "EMPLOYEUR|SALARIE|TRAVAILLEUR", "AVOCAT", "POMPIER", "ELU PUBLIC", "MAGISTRAT|JURE\\b|ARBITRE", "ENTOURAGE", "PROFESSIONNEL DE SANTE", "TRANSPORT EN COMMUN|TRANSPORT PUBLIC|AUTOCAR",
  "TRANSPORT ROUTIER|MARCHANDISE", "ANIMA|BOVIN|CHIEN", "VEGETAL|SEMENCE|PHYTO", "MEDICAMENT|PHARMAC", "SPORTI", "TERRORIS", "GUERRE|HUMANITE", "NUCLEAIRE|RADIOACT", "EAUX INTERIEURES|VOIE D'EAU", "REMONTEE MECANIQUE", "ENSEIGNANT|SCOLAIRE", "ETRANGER", "RACE|ETHNIE|RELIGION", "SEXE|SEXUEL", "MUTILATION|MORT\\b", "MINEUR", "DELEGATION DE CONDUITE"].map((d) => new RegExp(`\\b(${d})`));
/** Même texte que les libellés : majuscules, sans accent. */
const officiel = (s: string) => plat(s).toUpperCase();

/**
 * Classement mixte : proximité de sens (modèle) et mots communs rares (liste officielle).
 * Le sens seul confond des libellés voisins ; les mots seuls ratent les tournures courantes.
 */
export function classer(rows: Row[], vecteurs: Int8Array, phrases: string[], sens: Float32Array[], limite = 12): Proposition[] {
  const n = rows.length, df = new Map<string, number>(), listes = rows.map((r) => mots(r[3]));
  for (const l of listes) for (const m of l) df.set(m, (df.get(m) ?? 0) + 1);
  const poids = (m: string) => Math.log(n / (df.get(m) ?? n));
  const best = new Float32Array(n).fill(-1e9), quelle = new Uint8Array(n);

  phrases.forEach((p, k) => {
    const q = sens[k], sims = new Float32Array(n);
    let somme = 0, carres = 0;
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let d = 0, o = i * DIM; d < DIM; d++) s += q[d] * vecteurs[o + d];
      sims[i] = s; somme += s; carres += s * s;
    }
    const moyenne = somme / n, ecart = Math.sqrt(carres / n - moyenne ** 2) || 1;
    const ajouts = EQUIVALENTS.filter(([re]) => re.test(plat(p))).map(([, m]) => m).join(" ");
    const miens = new Set(mots(`${p} ${ajouts}`).filter((m) => df.has(m)));
    const total = Math.sqrt([...miens].reduce((s, m) => s + poids(m) ** 2, 0)) || 1;
    for (let i = 0; i < n; i++) {
      let commun = 0, norme = 0;
      for (const m of listes[i]) { const w = poids(m) ** 2; norme += w; if (miens.has(m)) commun += w; }
      const s = (sims[i] - moyenne) / ecart + 6 * (commun / (total * Math.sqrt(norme || 1))) - (k === 0 && phrases.length > 1 ? 0.3 : 0);
      if (s > best[i]) { best[i] = s; quelle[i] = k; }
    }
  });

  const recit = phrases.join(" "), hors = DOMAINES.filter((d) => !d.test(officiel(recit)));
  const rang = new Map(rows.map((r, i) => [r[0], i])), poses = new Set<number>();
  // Le texte entier (0) passe en dernier : la phrase précise explique mieux le rapprochement.
  for (let k = phrases.length - 1; k >= 0; k--) for (const c of reperes(phrases[k])) {
    const i = rang.get(c);
    if (i !== undefined && !poses.has(i)) { poses.add(i); best[i] = Math.max(best[i], 5) + 6; quelle[i] = k; }
  }
  for (let i = 0; i < n; i++) {
    const q = rows[i][3];
    if (!poses.has(i)) for (const d of hors) if (d.test(q)) best[i] -= 2;
    if (/^(RECIDIVE|REITERATION)/.test(q) && !/r[ée]cidiv|d[ée]j[àa] condamn/i.test(recit)) best[i] -= 2;
    if (/^(TENTATIVE|COMPLICITE)/.test(q) && !/tent|essay|complic|aid[ée]/i.test(recit)) best[i] -= 1.5;
    if (/TERRORIS|CRIME DE GUERRE|CRIME CONTRE L'HUMANITE|PERSONNE MORALE|REDEVABLE DE L'AMENDE/.test(q) && !/terroris|guerre|soci[ée]t[ée]|entreprise/i.test(recit)) best[i] -= 1.5;
  }
  const ordre = Array.from({ length: n }, (_, i) => i).sort((a, b) => best[b] - best[a]).slice(0, limite * 3);
  // Chaque phrase du récit garde une place : un fait net ne doit pas masquer les autres.
  const prises = new Set<number>(poses);
  if (phrases.length > 1) for (let k = 1; k < phrases.length; k++) ordre.filter((i) => quelle[i] === k).slice(0, 2).forEach((i) => prises.add(i));
  for (const i of ordre) { if (prises.size >= limite) break; prises.add(i); }
  const haut = best[ordre[0]];
  // Loin du premier, le rapprochement n'apprend plus rien. Une phrase sans repère se mesure à son propre meilleur résultat,
  // sinon le repère d'une autre phrase l'effacerait.
  const reperees = new Set([...poses].map((i) => quelle[i])), hauts = new Map<number, number>();
  for (const i of prises) hauts.set(quelle[i], Math.max(hauts.get(quelle[i]) ?? 0, best[i]));
  const garde = (i: number) => best[i] > haut * (poses.size ? 0.46 : 0.6) || (quelle[i] > 0 && !reperees.has(quelle[i]) && best[i] > Math.max(4, hauts.get(quelle[i])! * 0.85));
  return [...prises].filter(garde).sort((a, b) => best[b] - best[a]).slice(0, limite).map((i) => {
    const p = phrases[quelle[i]], miens = new Set(mots(p));
    return { natinf: rows[i][0], score: Math.max(1, Math.round((best[i] / haut) * 100)), phrase: p, communs: listes[i].filter((m) => miens.has(m) && poids(m) > 2).slice(0, 4) };
  });
}
