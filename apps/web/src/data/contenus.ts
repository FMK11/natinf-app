import type { ArticleRef } from "../lib/articles.ts";
import type { Row } from "../lib/types.ts";
import { GROUPES } from "./regles.ts";

/** Tout code cité ici est surveillé : la veille signale s'il change de libellé ou disparaît. */

export interface Memento { id: string; title: string; subtitle: string; natinfs: number[] }
export const MEMENTOS: Memento[] = [
  { id: "police-municipale", title: "Police municipale et ASVP", subtitle: "Stationnement, bruit, propreté, chiens",
    natinfs: [7587, 21202, 26962, 31089, 21200, 7560, 201, 1086, 98, 6068, 13313, 225, 22160, 22158, 22159, 6252] },
  { id: "securite-routiere", title: "Sécurité routière", subtitle: "Vitesse, priorités, équipements, permis, assurance",
    natinfs: [35273, 35274, 25386, 25387, 11302, 11301, 21527, 21526, 210, 203, 256, 11325, 6096, 23800, 12929, 12931, 12932, 7536, 6163, 50, 42] },
  { id: "alcool-stupefiants", title: "Alcool et stupéfiants au volant", subtitle: "Seuils, délits et refus de dépistage",
    natinfs: [13322, 31060, 25434, 33329, 1247, 41, 51, 23761, 23762, 40246, 180, 7991] },
  { id: "environnement", title: "Déchets et espaces naturels", subtitle: "Dépôts sauvages, brûlage, forêt, chasse",
    natinfs: [1086, 98, 7916, 29646, 22661, 33756, 7930, 7929, 7923, 11886, 3415, 321, 5982, 5983] },
  { id: "ordre-public", title: "Ordre public", subtitle: "Attroupement, manifestation, outrage, rébellion, armes",
    natinfs: [1160, 12260, 12262, 27328, 28118, 34340, 7887, 7889, 7888, 90, 570, 12031] },
  { id: "atteintes-courantes", title: "Atteintes courantes", subtitle: "Vols, menaces, violences",
    natinfs: [7151, 7872, 7871, 12001, 7900, 20731] },
  { id: "six-points", title: "Retrait de 6 points", subtitle: "Et le seul cas à 9 points",
    natinfs: GROUPES["six-points"].flatMap((g) => g.natinfs) },
  { id: "six-points-accidents", title: "Accidents corporels : 6 points", subtitle: "Homicide et blessures par un conducteur",
    natinfs: GROUPES["six-points-accidents"].flatMap((g) => g.natinfs) },
  { id: "deux-roues", title: "Contrôle des deux-roues", subtitle: "Contrôle technique, casque, permis, bruit, passagers",
    natinfs: GROUPES["deux-roues"].flatMap((g) => g.natinfs) },
  { id: "inter-files", title: "Circulation inter-files", subtitle: "Où, à quelle vitesse et pour qui",
    natinfs: GROUPES["inter-files"].flatMap((g) => g.natinfs) },
  { id: "conduite-acrobatique", title: "Conduite acrobatique et rodéos", subtitle: "De la contravention au délit",
    natinfs: GROUPES["conduite-acrobatique"].flatMap((g) => g.natinfs) },
  { id: "gaz-hilarant", title: "Gaz hilarant et produits détournés", subtitle: "Protoxyde d'azote : usage, détention, vente, provocation",
    natinfs: GROUPES["gaz-hilarant"].flatMap((g) => g.natinfs) },
];

export const LISTES_DEFAUT = [
  { id: "favoris", name: "Mes favoris", description: "Vos infractions les plus utilisées", natinfs: [] as number[] },
  { id: "controle-routier", name: "Contrôle routier", description: "Vitesse, alcool, téléphone, équipements", natinfs: [25386, 25387, 11302, 11301, 21527, 21526, 23800, 210, 12929, 13322, 1247] },
  { id: "nuisances-dechets", name: "Salubrité et bruit", description: "Dépôts sauvages, tapage", natinfs: [1086, 98, 6068, 13313] },
];

export interface Theme { slug: string; label: string; groupe: string; motifs: string[] }
/** Motifs cherchés en début de mot dans la qualification officielle (majuscules sans accent). */
export const THEMES: Theme[] = [
  { slug: "route", label: "Circulation routière", groupe: "Code de la route", motifs: ["C.ROUTE"] },
  { slug: "personnes", label: "Atteintes aux personnes", groupe: "Ordre public", motifs: ["VIOLENCE", "MENACE", "BLESSURE", "INJURE", "DIFFAMATION", "HARCELEMENT", "OUTRAGE", "REBELLION", "HOMICIDE", "AGRESSION"] },
  { slug: "biens", label: "Atteintes aux biens", groupe: "Patrimoine", motifs: ["VOL ", "DEGRADATION", "ESCROQUERIE", "RECEL", "DESTRUCTION", "ABUS DE CONFIANCE", "EXTORSION"] },
  { slug: "stupefiants", label: "Stupéfiants et alcool", groupe: "Santé publique", motifs: ["STUPEFIANT", "ALCOOL", "IVRESSE"] },
  { slug: "environnement", label: "Environnement et déchets", groupe: "Cadre de vie", motifs: ["DECHET", "ORDURE", "POLLUTION", "FORET", "CHASSE", "PECHE", "BRULAGE", "C.ENVIR"] },
  { slug: "animaux", label: "Animaux", groupe: "Cadre de vie", motifs: ["ANIMAL", "ANIMAUX", "CHIEN"] },
  { slug: "armes", label: "Armes et explosifs", groupe: "Sécurité", motifs: ["ARME ", "ARMES", "MUNITION", "EXPLOSIF"] },
  { slug: "urbanisme", label: "Urbanisme et commerce", groupe: "Aménagement", motifs: ["C.URBANISME", "C.CONSTRUCT", "C.COMMERCE", "DEBIT DE BOISSON"] },
];

export interface Profil { id: string; name: string; description: string; motifs: string[] }
export const PROFILS: Profil[] = [
  { id: "police-municipale", name: "Police municipale et ASVP", description: "Route, stationnement, bruit, déchets, animaux", motifs: ["STATIONNEMENT", "BRUIT", "TAPAGE", "CHIEN", "ORDURE", "C.ROUTE"] },
  { id: "gendarmerie-police", name: "Gendarmerie et police nationale", description: "Code pénal, route, stupéfiants, armes", motifs: ["C.PENAL", "C.ROUTE", "STUPEFIANT", "ARME"] },
  { id: "environnement", name: "Environnement (OFB, ONF)", description: "Déchets, chasse, pêche, forêt, eau", motifs: ["C.ENVIR", "C.FORESTIER", "DECHET"] },
  { id: "douanes", name: "Douanes", description: "Marchandises, tabac, contrefaçon", motifs: ["C.DOUANES", "C.I.B.S", "TABAC", "CONTREFACON"] },
  { id: "transports", name: "Contrôle des transports", description: "Poids lourds, chronotachygraphe, temps de conduite", motifs: ["C.TRANSPORTS", "TACHYGRAPHE", "TRANSPORT ROUTIER"] },
  { id: "justice", name: "Magistrats, greffiers, avocats", description: "Délits et crimes du code pénal", motifs: ["C.PENAL"] },
];

type Test = (row: Row, def: ArticleRef[]) => boolean;
export interface Categorie { id: string; name: string; description: string; test: Test }
const cite = (def: ArticleRef[], re: RegExp) => def.some((a) => re.test(a.key));
/** Catégories déduites des articles cités par le fichier officiel : aucune liste tenue à la main. */
export const CATEGORIES: Categorie[] = [
  { id: "a_la_volee", name: "Sans interception", description: "Infractions dont le titulaire de la carte grise est redevable (art. L121-3 et R121-6 du code de la route)",
    test: (_, d) => cite(d, /^C\.ROUTE:(R121-6|L121-3)$/) },
  { id: "route_cl1_4", name: "Contraventions routières, classes 1 à 4", description: "Contraventions du code de la route des quatre premières classes",
    test: (r, d) => r[1] === "contravention" && r[2] >= 1 && r[2] <= 4 && cite(d, /^C\.ROUTE:R/) },
  { id: "maintien_ordre", name: "Ordre public", description: "Attroupements, manifestations, outrage et rébellion (code pénal, art. 431-3 à 431-10, 433-5 à 433-10, R645-14)",
    test: (_, d) => cite(d, /^C\.PENAL:(431-(3|4|5|6|7|8|8-1|9|9-1|10)|433-(5|5-1|6|7|8|9|10)|R645-14)$/) },
  { id: "incendie_foret", name: "Feux de forêt", description: "Prévention et répression des incendies (code forestier, art. L131, R131, L163-3, L163-4, R163-2)",
    test: (_, d) => cite(d, /^C\.FORESTIER:([LR]131-|L163-[34]$|R163-2$)/) },
];

/** Codes affichés par les calculateurs. */
export const NATINF_OUTILS = {
  vitesse: { inf5_50: 35273, inf5: 35274, inf20_50: 25386, inf20: 25387, de20: 11302, de30: 11301, de40: 21527, de50: 21526 },
  alcoolemie: { general: 13322, probatoire: 31060, eleve: 31061, accompagnateur: 31062, transport: 25434, ead: 33329, delit: 1247 },
} as const;

export function codesSuivis(): Map<number, string[]> {
  const out = new Map<number, string[]>();
  const add = (n: number, usage: string) => out.set(n, [...(out.get(n) ?? []), usage]);
  for (const m of MEMENTOS) for (const n of m.natinfs) add(n, `memento:${m.id}`);
  for (const l of LISTES_DEFAUT) for (const n of l.natinfs) add(n, `liste:${l.id}`);
  for (const [o, codes] of Object.entries(NATINF_OUTILS)) for (const n of Object.values(codes)) add(n, `outil:${o}`);
  return out;
}
