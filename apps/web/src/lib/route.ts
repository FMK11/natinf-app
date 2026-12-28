import { parseRefs } from "./articles.ts";
import type { Statut } from "./mesures.ts";
import type { Nature, Row } from "./types.ts";

/*
 * Contrôles et mesures au bord de la route, tirés du code de la route (SOURCES_ROUTE, surveillés par la veille).
 * Immobilisation, fourrière et points : phrase officielle citée telle quelle. Au moindre doute, le mot le dit.
 */

export interface Controle { nom: string; statut: Statut; mot: string; detail: string; citation?: string; article?: string }
interface Fiche { nature: Nature; classe: number; qualification: string; definition: string; repression: string }
interface Texte { key: string; texte: string }

const R = "C.ROUTE:";
/** Définitions, responsabilité, immobilisation : ces articles citent les mesures sans dire pour quelle infraction. */
const GENERAL = /^C\.ROUTE:(?!L224-1[678]$|R224-6$|L325-3-1$)(R110-|R311-1$|[LR]121-|[LR]325-|[LR]130-|[LR]22[34]-)/;
const routiers = (raw: string) => parseRefs(raw).map((a) => a.key).filter((k) => k.startsWith(R));

/** L. 224-1, I : cas où le permis est retenu dès la constatation. */
const CAS: [RegExp, string, string][] = [
  [/^L(234-1|234-8)$/, "1° et 2°", "État alcoolique délictuel établi ou présumé, ou refus de s'y soumettre"],
  [/^L235-[13]$/, "3° et 4°", "Dépistage de stupéfiants positif, usage soupçonné ou refus de s'y soumettre"],
  [/^L237-1$/, "2°, 4° et 4° bis", "Ivresse manifeste, stupéfiants ou substance de la liste, consommation soupçonnée"],
  [/^L233-1(-1)?$/, "8°", "Refus d'obtempérer"],
  [/^L236-[12]$/, "9°", "Rodéo motorisé"],
];
/** R. 224-19-1, version du 29 décembre 2025 : infractions qui, ajoutées au téléphone tenu en main, font retenir le permis. */
export const AVEC_TELEPHONE: [string, string[]][] = [
  ["Conduite sur la chaussée", ["R412-9", "R412-10"]],
  ["Distances de sécurité", ["R412-12"]],
  ["Lignes continues", ["R412-19", "R412-22"]],
  ["Feux de signalisation", ["R412-30", "R412-31"]],
  ["Vitesse", ["L413-1", "R413-14", "R413-17"]],
  ["Dépassement", ["R414-4", "R414-6", "R414-7", "R414-11", "R414-16"]],
  ["Stop et cédez-le-passage", ["R415-6", "R415-7"]],
  ["Priorité aux piétons", ["R415-11"]],
];
const LISTE = new Set(AVEC_TELEPHONE.flatMap(([, l]) => l));
export const TELEPHONE = 23800;

/** Titulaire de la carte grise poursuivi pour l'amende seule, ou personne qui ne conduit pas. */
const SANS_CONDUCTEUR = /REDEVABLE|RESPONSABLE PECUNIAIREMENT|PAR EMPLOYEUR|PAR DONNEUR D'ORDRE|PAR COMMETTANT|INTERVENTION A DISTANCE|INTERVENANT A DISTANCE/;
/** Sans permis à retenir ni points à perdre. */
const ELEVE = /PAR ELEVE CONDUCTEUR/;

function retention(d: Fiche): Controle {
  const nom = "Rétention du permis", article = "C.ROUTE:L224-1";
  const cles = routiers(d.repression).concat(routiers(d.definition)).map((k) => k.slice(R.length));
  const non = (detail: string): Controle => ({ nom, statut: "non", mot: "Non prévue", detail, article });
  if (SANS_CONDUCTEUR.test(d.qualification)) return non("L'infraction ne vise pas le conducteur");
  if (ELEVE.test(d.qualification)) return non("L'élève conducteur n'a pas de permis, et ce cas ne s'applique pas à l'accompagnateur (II)");
  const def = routiers(d.definition).map((k) => k.slice(R.length));
  // L. 234-16 et 17 : antidémarrage par éthylotest, qui cite l'alcool sans que l'état alcoolique soit en cause
  const cas = d.nature === "delit" && !def.some((k) => /^L234-1[67]$/.test(k)) ? CAS.find(([re]) => def.some((k) => re.test(k))) : undefined;
  if (cas && /^(RECIDIVE D[E'] ?)?(INCITATION|ORGANISATION|PROMOTION)/.test(d.qualification)) return { nom, statut: "possible", mot: "Selon le cas", detail: "Obligatoire si la personne est aussi le conducteur (I, 9°)", article };
  if (cas) return { nom, statut: "oui", mot: "Obligatoire", detail: `${cas[2]} (I, ${cas[1]}). Par un officier ou un agent de police judiciaire`, article };
  const exces = Number(/VITESSE.*?(?:D'AU MOINS|EGAL OU SUPERIEUR A|SUPERIEUR OU EGAL A) (\d+) ?KM/.exec(d.qualification)?.[1] ?? 0);
  if (exces >= 40 || def.includes("L413-1")) return { nom, statut: "oui", mot: "Obligatoire", detail: "Dépassement de 40 km/h ou plus, véhicule intercepté et appareil homologué (I, 5°). Agents de police judiciaire adjoints habilités", article };
  if (def.includes("R412-6-1") && /TELEPHONE/.test(d.qualification)) return { nom, statut: "possible", mot: "Selon le cas", detail: "Non prévue pour le téléphone seul. Obligatoire si le véhicule est intercepté et qu'une infraction de la liste (R. 224-19-1) est établie en même temps (I, 7°), ou en cas d'accident corporel ou mortel (I, 6°)", article };
  if (cles.some((k) => LISTE.has(k)) && def.some((k) => LISTE.has(k))) return { nom, statut: "possible", mot: "Selon le cas", detail: "Non prévue pour cette infraction seule. Obligatoire si le véhicule est intercepté et que l'usage du téléphone tenu en main est établi en même temps (I, 7°)", article };
  return non("Aucun des cas de la liste ne vise cette infraction seule");
}

/** Phrase entière, sans son numéro de paragraphe. */
const phrases = (t: string) => t.replace(/[\u00a0\u202f]/g, " ").split(/\n|(?<=[.;]) (?=[A-ZÀÉ])/).map((s) => s.replace(/^\s*(?:[IVX]+(?: bis| ter)?\s*\.?\s*[-–—]|[-–—])\s*/, "").trim()).filter(Boolean);
/** Phrase qui pose elle-même une condition : le mot ne peut pas être « Possible » tout court. */
/** « Dans le cas prévu au I » d'un article qui ne punit que cela n'est pas une réserve. */
const CONDITION = /^(?!dans (?:tous les cas|le cas prévu au I du présent article|les cas prévus aux 1° à 3° du I))(en cas d|lorsqu|dans (?:ce|le|les|tous)|si |à défaut|toutefois|pour les?)/i;
const NOMBRE: Record<string, number> = { un: 1, "d'un": 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6 };

function pointsDe(phrase: string): number | null {
  if (/trois quarts du nombre maximal/i.test(phrase)) return 9;
  if (/moitié du nombre (?:maximal de points|de points (?:maximal|initial))/i.test(phrase)) return 6;
  const m = /réduction (?:de |d')?(un|deux|trois|quatre|cinq|six|[1-6]) points?/i.exec(phrase) ?? /réduction d'(un) point/i.exec(phrase);
  return m ? NOMBRE[m[1].toLowerCase()] ?? Number(m[1]) : null;
}

function points(d: Fiche, t: Texte[], annonce?: number): Controle {
  const nom = "Points", base = "C.ROUTE:L223-1";
  if (SANS_CONDUCTEUR.test(d.qualification)) return { nom, statut: "non", mot: "Aucun", detail: "L'infraction ne vise pas le conducteur", article: "C.ROUTE:L121-3" };
  if (ELEVE.test(d.qualification)) return { nom, statut: "non", mot: "Aucun", detail: "Le retrait vise le titulaire d'un permis de conduire", article: base };
  const mot = (n: number) => `${n} point${n > 1 ? "s" : ""}`;
  // Excès de vitesse : un barème par tranche dans le même article
  const v = t.find((a) => a.key === "C.ROUTE:R413-14");
  if (v && /EXCES DE VITESSE|VITESSE/.test(d.qualification)) {
    const mini = Number(/D'AU MOINS (\d+) ?KM/.exec(d.qualification)?.[1] ?? -1);
    if (mini < 0) return { nom, statut: "verifier", mot: "Selon le cas", detail: "Aucun retrait sous 5 km/h, 1 point de 5 à moins de 20 km/h", article: v.key };
    const p = phrases(v.texte).find((s) => new RegExp(`compris entre ${mini} km/h`).test(s)), n = p ? pointsDe(p) : null;
    if (p && n) return { nom, statut: "oui", mot: mot(n), detail: "", citation: p, article: v.key };
  }
  // L. 234-16 renvoie à l'interdiction prononcée après un refus : les points de ce refus ne sont pas les siens
  if (routiers(d.definition).includes("C.ROUTE:L234-16")) return { nom, statut: "non", mot: "Aucun", detail: "L'article L. 234-16 n'en prévoit pas", article: "C.ROUTE:L234-16" };
  const def = new Set(routiers(d.definition)), toutes = t.flatMap((a) => { const l = phrases(a.texte); return l.flatMap((s, i) => (/plein droit/i.test(s) && /réduction/i.test(s) && /point/i.test(s) && pointsDe(s) ? [{ s, n: pointsDe(s)!, a, avant: l.slice(0, i).join(" ") }] : [])); });
  // L'article qui définit l'infraction passe avant ceux qui ne donnent que des peines complémentaires
  const propres = toutes.filter((x) => def.has(x.a.key)), trouvees = propres.length ? propres : toutes;
  if (!trouvees.length) return { nom, statut: "non", mot: "Aucun", detail: "Les articles cités n'en prévoient pas" };
  const sure = (x: (typeof trouvees)[number]): boolean | null => { // null : la phrase écarte cette infraction
    if (d.nature === "delit") return /phrase du I/i.test(x.s) ? /ETAT ALCOOLIQUE|IVRESSE/.test(d.qualification) === /seconde phrase/i.test(x.s) || null
      : /suspension ou de rétention/.test(x.s) ? /SUSPEN|RETENTION/.test(d.qualification) || null
      : /\bdélit/i.test(x.s) && !/dans (?:le|les) cas/i.test(x.s);
    const geste = /^(?:Sous réserve[^,]*, le|Le) (franchissement|chevauchement)/i.exec(x.s)?.[1].toUpperCase();
    if (geste) return d.qualification.startsWith(geste) || null;
    if (/par le conducteur/i.test(x.s)) return /^(CONDUITE|CIRCULATION)|PAR (LE )?CONDUCTEUR/.test(d.qualification) || (/PASSAGER/.test(d.qualification) ? null : false);
    const p = /prévues? au ([IVX]+)\b/.exec(x.s)?.[1];
    if (p) return new RegExp(`§${p}(?![IVX])`).test(d.repression) || false;
    if (!/^(Dans ce dernier cas, la|Cette(?: dernière)?|Ces|Les?|Toute) contraventions?|^Le fait de contrevenir/i.test(x.s)) return false;
    // Classe punie juste avant la phrase : une autre classe du même article n'emporte pas ces points
    const classes = [...x.avant.matchAll(/contraventions? de (?:la )?(première|deuxième|troisième|quatrième|cinquième|[1-5]e)/gi)].map((m) => ({ première: 1, deuxième: 2, troisième: 3, quatrième: 4, cinquième: 5 })[m[1].toLowerCase()] ?? Number(m[1][0]));
    if (!classes.length) return false;
    return (/^(?:Ces|Les|Toute) /i.test(x.s) ? classes.includes(d.classe) : classes.at(-1) === d.classe) || null;
  };
  const juges = trouvees.map((x) => ({ x, ok: sure(x) })), bons = juges.filter((j) => j.ok), douteux = juges.filter((j) => j.ok === false);
  const rendre = ({ s, a }: (typeof trouvees)[number], n: number): Controle => ({ nom, statut: "oui", mot: mot(n), detail: "", citation: s, article: a.key });
  if (bons.length && new Set(bons.map((j) => j.x.n)).size === 1) return rendre(bons[0].x, bons[0].x.n);
  if (!bons.length && !douteux.length) return { nom, statut: "non", mot: "Aucun", detail: "L'article en prévoit pour une autre infraction que celle-ci", article: trouvees[0].a.key };
  // Le nombre annoncé ailleurs n'est repris que si l'article le contient
  const y = annonce ? trouvees.find((z) => z.n === annonce) : undefined;
  if (y) return rendre(y, annonce!);
  return { nom, statut: "verifier", mot: "Selon le cas", detail: "", citation: (douteux[0] ?? bons[0]).x.s, article: (douteux[0] ?? bons[0]).x.a.key };
}

/** L. 325-1-2, I : cas où l'immobilisation et la fourrière se font sur autorisation du préfet. */
function parPrefet(d: Fiche, def: string[]): string | undefined {
  if (d.nature !== "delit" || !auVolant(d.qualification) || ELEVE.test(d.qualification)) return;
  const q = d.qualification, a = (re: RegExp) => def.some((k) => re.test(k));
  if (a(/^L234-1$/)) return /ACCOMPAGN/.test(q) ? undefined : "3°";
  if (a(/^L235-1$/)) return "4°";
  // Ivresse manifeste seule : le 4° bis parle de substances, le doute ne passe pas
  if (a(/^L237-1$/)) return /STUPEFIANTS|SUBSTANCES/.test(q) ? "4° bis" : undefined;
  if (/REFUS/.test(q) && a(/^(L234-8|L235-3)$/)) return "5°";
  if (a(/^L413-1$/) || /VITESSE D'AU MOINS 50 KM/.test(q)) return "6°";
  if (a(/^L233-1$/)) return "8°";
  return a(/^L221-2$/) && /SANS PERMIS/.test(q) ? "2°" : undefined;
}

function prescrite(nom: string, re: RegExp, t: Texte[], conf: Texte | undefined, d: Fiche): Controle {
  const def = routiers(d.definition).map((k) => k.slice(R.length)), cas = parPrefet(d, def);
  // Alcool établi avec stupéfiants ou substance : deux conditions des 3° à 4° bis
  if (cas && /ALCOOL/.test(d.qualification) && def.some((k) => /^L23[57]-1$/.test(k))) return { nom, statut: "oui", mot: "De plein droit", detail: "Si l'état alcoolique est établi par un appareil homologué, avec un dépistage de stupéfiants positif (I, 3° et 4°)", article: "C.ROUTE:L325-1-2" };
  for (const a of t) {
    const s = phrases(a.texte).find((p) => re.test(p) && /peu(?:t|vent)(?: également| être| en outre|,)*.*prescri/i.test(p));
    if (s) return { nom, statut: "possible", mot: CONDITION.test(s) ? "Selon le cas" : "Possible", detail: "", citation: s, article: a.key };
  }
  // Articles qui disent « est immobilisé », « peut être immobilisé » ou « peuvent entraîner l'immobilisation »
  if (nom === "Immobilisation") for (const a of t) {
    const s = phrases(a.texte).find((p) => /(?:est|peut être) immobilisé (?:et retiré|dans les conditions)|peuvent entraîner l'immobilisation/i.test(p));
    // R. 431-1 : seulement le deux-roues dont le conducteur est sans casque
    if (!s || (/deux roues/i.test(s) && /TRICYCLE|PASSAGER|REDEVABLE/.test(d.qualification))) continue;
    return /est immobilisé/i.test(s) ? { nom, statut: "oui", mot: "Obligatoire", detail: "", citation: s, article: a.key } : { nom, statut: "possible", mot: "Possible", detail: "", citation: s, article: a.key };
  }
  // L. 325-1-1 : la confiscation encourue ouvre l'immobilisation et la fourrière, sur autorisation
  if (cas) return { nom, statut: "possible", mot: "Avec accord", detail: `Sur autorisation préalable du préfet (I, ${cas})${conf ? ", ou du procureur de la République si la confiscation du véhicule est encourue (L. 325-1-1)" : ""}`, article: "C.ROUTE:L325-1-2" };
  if (conf && d.nature !== "autre") return { nom, statut: "possible", mot: "Avec accord", detail: "Confiscation du véhicule encourue : sur autorisation préalable du procureur de la République, donnée par tout moyen", article: "C.ROUTE:L325-1-1" };
  return { nom, statut: "non", mot: "Non prévue", detail: "Les articles cités n'en prévoient pas" };
}

/** Homicide routier et blessures routières : réprimés par le code pénal, mais le conducteur relève du code de la route. */
function accident(d: Fiche, textes: Texte[]): Controle[] {
  const a = textes.find((x) => x.key === "C.PENAL:221-21");
  const s = /221-1[89]/.test(d.definition) && a && phrases(a.texte).find((p) => /de plein droit à l'annulation du permis/i.test(p));
  const p = textes.find((x) => x.key === "C.ROUTE:L232-3"), retrait = p && phrases(p.texte).find((x) => pointsDe(x));
  return [
    ...depistages(d, [], true),
    // L. 232-4 ne vise que l'homicide et les blessures « routiers », pas l'homicide involontaire
    /221-6-1/.test(d.definition) ? { nom: "Rétention du permis", statut: "oui", mot: "Selon le cas", detail: "Obligatoire dans les cas d'accident mortel ou corporel de la liste (I, 1° à 6°)", article: "C.ROUTE:L224-1" }
      : { nom: "Rétention du permis", statut: "oui", mot: "Selon le cas", detail: "Obligatoire si l'état du conducteur peut être incompatible avec la conduite, jusqu'à l'examen médical à faire sous 72 heures (L. 232-4). Obligatoire aussi dans les cas d'accident corporel de l'article L. 224-1 (I, 1° à 6°)", article: "C.ROUTE:L232-4" },
    ...(retrait ? [{ nom: "Points", statut: "oui", mot: `${pointsDe(retrait)} points`, detail: "", citation: retrait, article: "C.ROUTE:L232-3" } as Controle] : []),
    ...(s && a ? [{ nom: "Permis après condamnation", statut: "oui", mot: "Annulé", detail: "", citation: s, article: a.key } as Controle] : []),
  ];
}

/** Transport routier automatisé : le retrait est dans le code des transports, et vise la personne habilitée. */
function aDistance(d: Fiche, textes: Texte[]): Controle[] {
  for (const a of textes.filter((x) => /^C\.TRANSPORTS:[LR]3[12]5[13]-/.test(x.key))) {
    const s = phrases(a.texte).find((p) => /plein droit/i.test(p) && pointsDe(p));
    if (s && !(/suspension ou de rétention/.test(s) && !/SUSPEN|RETENTION/.test(d.qualification))) return [{ nom: "Points", statut: "oui", mot: `${pointsDe(s)} points`, detail: "", citation: s, article: a.key }];
  }
  return [];
}

/** Rien si l'infraction n'est pas réprimée par le code de la route. `textes` : articles de définition et de répression. */
export function controles(d: Fiche, textes: Texte[], annonce?: number): Controle[] {
  if (d.nature === "autre" || /BATEAU/.test(d.qualification)) return [];
  if (/INTERVEN(?:TION|ANT) A DISTANCE/.test(d.qualification)) return aDistance(d, textes);
  const rep = new Set(routiers(d.repression)), def = new Set(routiers(d.definition));
  const routier = !/CONSTRUCTEUR/.test(d.qualification) && parseRefs(d.definition).some((a) => /^C\.PENAL:221-(6-1|18|19|20)$/.test(a.key));
  if (routier) return accident(d, textes);
  if (![...rep].some((k) => !GENERAL.test(k))) return [];
  const route = textes.filter((a) => a.texte && (rep.has(a.key) || def.has(a.key)) && !GENERAL.test(a.key)).sort((a, b) => Number(rep.has(b.key)) - Number(rep.has(a.key)));
  const deRepression = route.filter((a) => rep.has(a.key));
  const conf = (d.nature === "delit" || d.classe === 5) && !/REDEVABLE/.test(d.qualification) ? deRepression.find((a) => /confiscation (?:obligatoire )?(?:du|des|d'un ou de plusieurs) véhicules?/i.test(a.texte)) : undefined;
  const liste = [
    retention(d),
    prescrite("Immobilisation", /immobilisation/i, route, conf, d),
    prescrite("Fourrière", /fourrière/i, route, conf, d),
    points(d, route, annonce),
  ];
  const volant = auVolant(d.qualification);
  // Vente, publicité, déclaration : rien à dire si aucune mesure n'existe
  return volant || liste.some((c) => c.statut !== "non") ? [...depistages(d, deRepression), ...(volant ? liste : liste.filter((c) => c.statut !== "non"))] : [];
}

/** Personne au volant : seule une infraction de conduite ouvre un dépistage. */
const AU_VOLANT = /CONDUCTEUR|CONDUITE|CIRCULATION|CIRCULER|VITESSE|DEPASSEMENT|PRIORITE|FRANCHISSEMENT|CHEVAUCHEMENT|CHANGEMENT DE DIRECTION|MARCHE ARRIERE|ENGAGEMENT D'UN VEHICULE|ACCOMPAGNEMENT D'UN ELEVE/;
const PAS_AU_VOLANT = /^(RECIDIVE D[E'] ?)?(VENTE|MISE EN VENTE|MISE A DISPOSITION|ORGANISATION|INCITATION|PROMOTION|PROPAGANDE|FABRICATION|IMPORTATION|EXPLOITATION|DELIVRANCE|REALISATION|EXERCICE|VIOLENCE|PUBLICITE|IMPLANTATION|FAUSSE|TRANSFORMATION|PROPOSITION|NON DECLARATION|NON JUSTIFICATION|ENTRAVE|TENTATIVE D'ENTRAVE|OBSTACLE|DEPOT|PERSONNE)|PASSAGER|PIETON (?:HORS|SANS|CIRCULANT SUR|EMPRUNTANT)|ENSEIGNEMENT|EXAMEN DU|SIGNALISATION PAR|IRREGULIERE D'UN PIETON|CIRCULATION D'UN ANIMAL/;
const auVolant = (q: string) => AU_VOLANT.test(q) && !PAS_AU_VOLANT.test(q) && !SANS_CONDUCTEUR.test(q);

/** L. 234-3 et L. 235-2 : dépistage imposé ou permis selon la peine encourue ou l'accident. */
function depistages(d: Fiche, rep: Texte[], corporel = false): Controle[] {
  if (!corporel && !auVolant(d.qualification)) return [];
  const mini = Number(/VITESSE D'AU MOINS (\d+) ?KM/.exec(d.qualification)?.[1] ?? -1);
  // Suspension encourue pour cette infraction : une phrase réservée à la dernière contravention de l'article ne compte que pour elle
  const encourue = (/EXCES DE VITESSE/.test(d.qualification) ? mini >= 30 : rep.some((a) => phrases(a.texte).some((p) => /suspension/i.test(p) && /permis de conduire/i.test(p) && /peine complémentaire|^\d+° La suspension/i.test(p) && (!/dernière|dernier/i.test(p) || points(d, [a]).statut === "oui"))));
  const alcool: Controle = corporel ? { nom: "Dépistage d'alcool", statut: "oui", mot: "Obligatoire", detail: "Conducteur impliqué dans un accident corporel", article: "C.ROUTE:L234-3" }
    : encourue ? { nom: "Dépistage d'alcool", statut: "oui", mot: "Obligatoire", detail: "L'infraction est punie de la suspension du permis, peine complémentaire", article: "C.ROUTE:L234-3" }
    : { nom: "Dépistage d'alcool", statut: "possible", mot: "Possible", detail: "Même sans infraction ni accident", article: "C.ROUTE:L234-9" };
  return [alcool, corporel ? { nom: "Dépistage de stupéfiants", statut: "oui", mot: "Obligatoire", detail: "Conducteur impliqué dans un accident mortel ou corporel", article: "C.ROUTE:L235-2" }
    : { nom: "Dépistage de stupéfiants", statut: "possible", mot: "Possible", detail: "Auteur présumé d'une infraction au code de la route. Obligatoire en cas d'accident mortel ou corporel", article: "C.ROUTE:L235-2" }];
}

/** Paragraphe d'un article d'après son numéro, « 7° », « 4° bis » ou « II », sans ce numéro. */
export function alinea(texte: string, n: string): string | undefined {
  const re = new RegExp(`^\\s*${n}(?! (?:bis|ter))\\s*(?:\\.\\s*)?[-–—]?\\s*(?=[A-ZÀÉ])`);
  return texte.replace(/[\u00a0\u202f]/g, " ").split("\n").find((l) => re.test(l))?.replace(re, "").trim();
}

/** Codes NATINF définis par l'un des articles du code de la route, hors titulaire redevable et élève conducteur. */
export const codesDe = (rows: Row[], articles: string[]) => {
  const cles = new Set(articles.map((a) => R + a));
  return rows.filter((r) => /^(contravention|delit)$/.test(r[1]) && !SANS_CONDUCTEUR.test(r[3]) && !ELEVE.test(r[3]) && !/^RECIDIVE/.test(r[3]) && routiers(r[4]).some((k) => cles.has(k)) && routiers(r[5] ?? "").some((k) => cles.has(k)));
};

/** Délit que son article permet d'éteindre par une amende forfaitaire : phrase officielle. */
/** Alinéas ou paragraphes d'un article cités dans une référence, ex. « ART.L.3611-4 AL.1,AL.3 ». */
function passages(ref: string, cle: string, re: RegExp): string[] {
  const num = cle.slice(cle.lastIndexOf(":") + 1).replace(/^([LR])/, "$1.").replace(/[.*]/g, "\\$&");
  const suite = new RegExp(`ART\\.${num}(?![\\d-])([^;]*?)(?=ART\\.|[, ][LR]\\.\\d|$)`).exec(ref)?.[1] ?? "";
  return [...suite.matchAll(re)].map((m) => m[1]);
}
/** Amende forfaitaire réservée à un délit précis de l'article. null : la référence ne permet pas de trancher. */
function delitVise(d: Fiche, a: Texte, phrase: string): boolean | null {
  if (/^Pour le délit (?:prévu|mentionné) au (?:même )?premier alinéa/i.test(phrase)) {
    const al = passages(d.definition, a.key, /AL\.(\d+)/g);
    const puni = passages(d.repression, a.key, /AL\.(\d+)/g);
    if (!al.length) return null;
    return al.every((n) => n === "1") ? true : !al.includes("1") || (puni.length > 0 && !puni.includes("1")) ? false : null;
  }
  const point = /pour l'infraction mentionnée au (\d+)° du I du présent article/i.exec(phrase)?.[1];
  if (!point) return null;
  const rang = passages(d.definition, a.key, /(\d+)°/g), par = passages(d.definition, a.key, /§([IVX]+)/g);
  if (par.some((p) => p !== "I")) return false;
  return rang.length ? rang.includes(point) : null;
}

export function forfaitaire(d: Fiche, textes: Texte[]): Controle | undefined {
  if (d.nature !== "delit") return;
  const rep = new Set(parseRefs(d.repression).map((a) => a.key)), nom = "Amende forfaitaire";
  for (const a of textes) {
    const l = rep.has(a.key) ? phrases(a.texte) : [], s = l.find((p) => /action publique/i.test(p) && /éteinte/i.test(p) && /amende forfaitaire/i.test(p));
    if (!s) continue;
    if (/RECIDIVE/.test(d.qualification) && !/y compris en cas de récidive/i.test(s)) return { nom, statut: "non", mot: "Non", detail: "Exclue en récidive, sauf si la loi en dispose autrement", article: "C.P.P:495-17" };
    const vise = delitVise(d, a, s);
    if (vise === false) return { nom, statut: "non", mot: "Non", detail: "", citation: s, article: a.key };
    if (vise) return { nom, statut: "possible", mot: "Possible", detail: "", citation: s, article: a.key };
    // Inscrite dans le I sans dire si elle vaut pour les cas aggravés des paragraphes suivants
    const avant = a.texte.slice(0, a.texte.indexOf(s)).match(/(?:^|\n)\s*[IVX]+\s*\.?\s*[-–—]/g) ?? [], paragraphes = passages(d.repression, a.key, /§([IVX]+)/g);
    if (avant.length === 1 && a.texte.indexOf(s) > 0 && /\n\s*II\s*\.?\s*[-–—]/.test(a.texte) && paragraphes.length && !paragraphes.includes("I"))
      return { nom, statut: "possible", mot: "Selon le cas", detail: "L'article l'inscrit à son I, avec le délit simple, et n'en dit rien pour les cas aggravés", article: a.key };
    return { nom, statut: "possible", mot: (a.texte.match(/\bpuni/gi)?.length ?? 0) > 1 || CONDITION.test(s) ? "Selon le cas" : "Possible", detail: "", citation: s, article: a.key };
  }
}

const REMPLACE = /permis|rétention|points?\b|immobilis|fourrière|dépistage|alcoolémie|forfaitaire|sans interception|redevable|€|euros|emprisonnement/i;
/** Note de rédaction, sans les paragraphes sur ce que la loi tranche déjà plus haut. Une liste suit le sort de la phrase qui l'annonce. */
export function noteSure(t: string): string {
  const blocs: string[] = [];
  for (const l of t.split("\n").map((x) => x.trim()).filter(Boolean)) {
    if (/^[-•*]/.test(l) && blocs.length) blocs[blocs.length - 1] += `\n${l}`;
    else blocs.push(l);
  }
  return blocs.filter((b) => !REMPLACE.test(b)).join("\n");
}
