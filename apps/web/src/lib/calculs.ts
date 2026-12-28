import { NATINF_OUTILS } from "../data/contenus.ts";

/* Calculs purs, sans affichage. Chaque seuil vient de l'article cité et est testé à sa limite dans tests/calculs.test.ts. */

const V = NATINF_OUTILS.vitesse, A = NATINF_OUTILS.alcoolemie;

export type Radar = "fixe" | "mouvement" | "deduite";

/**
 * Vitesse retenue : arrêté du 4 juin 2009, art. 6. Fixe : 5 km/h sous 100 km/h, 5 % à partir de 100.
 * En mouvement : 10 km/h ou 10 %. Le résultat est arrondi à l'entier inférieur, en faveur du conducteur.
 */
export function vitesseRetenue(mesuree: number, radar: Radar): number {
  if (radar === "deduite") return mesuree;
  const m = radar === "fixe" ? 5 : 10;
  return Math.max(0, mesuree < 100 ? mesuree - m : Math.floor((mesuree * (100 - m)) / 100));
}

export interface ResultatVitesse {
  retenue: number; exces: number; natinf: number | null; delit: boolean; classe: number; points: number;
  /** Peine complémentaire de suspension : R413-14 II (dès 30 km/h), L413-1 II (dès 50 km/h) */
  suspension: boolean;
  /** Rétention immédiate si le véhicule est intercepté : L224-1 I 5° (dès 40 km/h) */
  retention: boolean;
}

export function calculVitesse(mesuree: number, limite: number, radar: Radar): ResultatVitesse {
  const retenue = vitesseRetenue(mesuree, radar), exces = retenue - limite, ville = limite <= 50;
  const r = (natinf: number | null, classe: number, points: number, delit = false): ResultatVitesse =>
    ({ retenue, exces, natinf, classe, points, delit, suspension: exces >= 30, retention: exces >= 40 });
  if (exces <= 0) return r(null, 0, 0);
  if (exces < 5) return ville ? r(V.inf5_50, 4, 0) : r(V.inf5, 3, 0);
  if (exces < 20) return ville ? r(V.inf20_50, 4, 1) : r(V.inf20, 3, 1);
  if (exces < 30) return r(V.de20, 4, 2);
  if (exces < 40) return r(V.de30, 4, 3);
  if (exces < 50) return r(V.de40, 4, 4);
  return r(V.de50, 0, 6, true);
}

export type Mesure = "air" | "sang";
export type Conducteur = "general" | "probatoire" | "eleve" | "accompagnateur" | "transport" | "ead";
/** R234-1 : seuil commun de 0,25 mg/L pour ces conducteurs, 0,10 mg/L pour les autres. */
const SEUIL_COMMUN: Conducteur[] = ["general", "accompagnateur"];
export interface ResultatAlcool { retenu: number; natinf: number | null; delit: boolean; points: number; retention: boolean; /** Seuil de l'infraction pour ce conducteur, puis seuil du délit, dans l'unité de la mesure */ seuil: number; seuilDelit: number }

/**
 * Air expiré en mg/L, sang en g/L. Calcul en millionièmes entiers pour éviter les erreurs d'arrondi aux seuils.
 * Marge de l'éthylomètre : arrêté du 8 juillet 2003, art. 15. Aucune marge appliquée à l'analyse de sang.
 */
export function calculAlcool(valeur: number, mesure: Mesure, conducteur: Conducteur, margeDeduite: boolean): ResultatAlcool {
  const u = Math.round(valeur * 1000) * 1000;
  const marge = mesure === "sang" || margeDeduite ? 0 : u < 400_000 ? 32_000 : u <= 2_000_000 ? (u * 8) / 100 : (u * 30) / 100;
  const net = Math.max(0, u - marge);
  const [delit, seuil] = mesure === "air"
    ? [400_000, SEUIL_COMMUN.includes(conducteur) ? 250_000 : 100_000]
    : [800_000, SEUIL_COMMUN.includes(conducteur) ? 500_000 : 200_000];
  const retenu = Math.floor(net / 1000) / 1000, seuils = { seuil: seuil / 1e6, seuilDelit: delit / 1e6 };
  if (net >= delit) return { retenu, natinf: A.delit, delit: true, points: 6, retention: true, ...seuils };
  if (net >= seuil) return { retenu, natinf: A[conducteur], delit: false, points: 6, retention: false, ...seuils };
  return { retenu, natinf: null, delit: false, points: 0, retention: false, ...seuils };
}

/* Dates au format AAAA-MM-JJ, calculées en UTC : ni fuseau ni changement d'heure. */
const lire = (iso: string) => new Date(`${iso}T00:00:00Z`);
const ecrire = (d: Date) => d.toISOString().slice(0, 10);

export function plusJours(iso: string, n: number): string {
  const d = lire(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return ecrire(d);
}

/** De quantième à quantième ; sans quantième équivalent (29 février, 31), dernier jour du mois. */
export function plusMois(iso: string, n: number): string {
  const d = lire(iso), jour = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const fin = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(jour, fin));
  return ecrire(d);
}
export const plusAns = (iso: string, n: number) => plusMois(iso, n * 12);

export function paques(an: number): string {
  const a = an % 19, b = Math.floor(an / 100), c = an % 100, d = Math.floor(b / 4), e = b % 4;
  const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433);
  const mois = Math.floor((h + l - 7 * m + 90) / 25), jour = (h + l - 7 * m + 33 * mois + 19) % 32;
  return `${an}-${String(mois).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
}

/** Jours fériés nationaux. Ceux propres à l'Alsace-Moselle et à l'outre-mer ne sont pas comptés. */
export function ferie(iso: string): boolean {
  const an = Number(iso.slice(0, 4)), p = paques(an);
  return ["01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11", "12-25"].includes(iso.slice(5)) ||
    [1, 39, 50].some((n) => plusJours(p, n) === iso);
}

/** Code de procédure pénale, art. 801 : samedi, dimanche ou jour férié, report au premier jour ouvrable. */
export function reporter(iso: string): string {
  let d = iso;
  while ([0, 6].includes(lire(d).getUTCDay()) || ferie(d)) d = plusJours(d, 1);
  return d;
}

export type Recours = "appel" | "pourvoi" | "opposition" | "oppositionHors";
/** Dernier jour utile. Le jour de la décision ne compte pas ; en jours francs, celui de l'échéance non plus. */
export function finRecours(depart: string, recours: Recours): string {
  return reporter(recours === "oppositionHors" ? plusMois(depart, 1) : plusJours(depart, recours === "pourvoi" ? 11 : 10));
}

export interface Prescription { id: string; label: string; ans: number | null; majorite?: boolean; article: string }
/** Action publique : CPP, art. 7, 8 et 9 */
export const ACTION: Prescription[] = [
  { id: "contravention", label: "Contravention", ans: 1, article: "C.P.P:9" },
  { id: "delit", label: "Délit, cas général", ans: 6, article: "C.P.P:8" },
  { id: "delit20", label: "Délit : trafic de stupéfiants puni de 10 ans, terrorisme, guerre", ans: 20, article: "C.P.P:8" },
  { id: "delitMineur10", label: "Délit de l'article 706-47 du CPP, 223-15-2 ou 223-15-3 du code pénal sur mineur", ans: 10, majorite: true, article: "C.P.P:8" },
  { id: "delitMineur20", label: "Délit des articles 222-12, 222-29-1 ou 227-26 du code pénal sur mineur", ans: 20, majorite: true, article: "C.P.P:8" },
  { id: "crime", label: "Crime, cas général", ans: 20, article: "C.P.P:7" },
  { id: "crime30", label: "Crime : trafic de stupéfiants, terrorisme, guerre, clonage, disparition forcée", ans: 30, article: "C.P.P:7" },
  { id: "crimeMineur", label: "Crime de l'article 706-47 du CPP sur mineur", ans: 30, majorite: true, article: "C.P.P:7" },
  { id: "imprescriptible", label: "Génocide et autres crimes contre l'humanité", ans: null, article: "C.P.P:7" },
];
/** Peine : code pénal, art. 133-2 à 133-4 */
export const PEINE: Prescription[] = [
  { id: "contravention", label: "Contravention", ans: 3, article: "C.PENAL:133-4" },
  { id: "delit", label: "Délit, cas général", ans: 6, article: "C.PENAL:133-3" },
  { id: "delit20", label: "Délit : trafic de stupéfiants puni de 10 ans, terrorisme, guerre", ans: 20, article: "C.PENAL:133-3" },
  { id: "crime", label: "Crime, cas général", ans: 20, article: "C.PENAL:133-2" },
  { id: "crime30", label: "Crime : trafic de stupéfiants, terrorisme, guerre, clonage, disparition forcée", ans: 30, article: "C.PENAL:133-2" },
  { id: "imprescriptible", label: "Génocide et autres crimes contre l'humanité", ans: null, article: "C.PENAL:133-2" },
];

/** Dernier jour avant prescription. `depart` : jour des faits, condamnation définitive, ou naissance du mineur. */
export function finPrescription(p: Prescription, depart: string): string | null {
  return p.ans === null ? null : plusAns(depart, p.ans + (p.majorite ? 18 : 0));
}

/** Garde à vue : échéances en heures réelles, justes aussi lors d'un changement d'heure. */
export const finGardeAVue = (debut: Date, heures: number) => new Date(debut.getTime() + heures * 3_600_000);
