import { parseRefs } from "./articles.ts";
import { emprisonnement, type Peine } from "./peines.ts";
import type { Nature } from "./types.ts";

/* Mesures déduites des textes surveillés par la veille (SOURCES_MESURES). Une condition légale est écrite, jamais laissée dans le vague. */

export type Statut = "oui" | "possible" | "non" | "verifier";
export interface Mesure { nom: string; statut: Statut; mot: string; detail: string; article: string }

/** 706-55 CPP : listes et plages, « 222-1 à 222-18 », suivies du code auquel elles appartiennent. */
const nombres = (a: string) => a.split("-").map(Number);
const comparer = (a: string, b: string) => {
  const x = nombres(a), y = nombres(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d; }
  return 0;
};
const LIVRES: [RegExp, string][] = [[/code de la défense/, "C.DEFENSE"], [/code de la sécurité intérieure/, "C.S.I"], [/code de l'environnement/, "C.ENVIR"], [/code de l'entrée et du séjour/, "C.E.S.E.D.A"]];

/** Vrai si l'article est cité par le texte, seul ou dans une plage. */
export function vise(texte: string, cle: string): boolean {
  const [code, numero] = cle.split(":"), lettre = /^[LRD]/.exec(numero)?.[0] ?? "", num = numero.slice(lettre.length);
  if (!/^\d[\d-]*$/.test(num)) return false;
  const plage = /(?:([LRD])\.? ?)?(\d+(?:-\d+)+)(?: à (?:([LRD])\.? ?)?(\d+(?:-\d+)+))?/g;
  for (const brut of texte.replace(/[’']/g, "'").split(/[;\n]/)) {
    const phrase = brut.replace(/\s+/g, " ");
    for (const m of phrase.matchAll(plage)) {
      if ((m[1] ?? "") !== lettre) continue;
      if (code === "C.PENAL" ? lettre : !LIVRES.some(([re, c]) => c === code && re.test(phrase))) continue;
      if (m[4] ? comparer(num, m[2]) >= 0 && comparer(num, m[4]) <= 0 : num === m[2]) return true;
    }
  }
  return false;
}

const mois = (p?: Peine) => { const m = /^(\d+) (an|mois)/.exec(p?.duree ?? ""); return m ? Number(m[1]) * (m[2] === "an" ? 12 : 1) : undefined; };
const dans = (liste: string, cle?: string) => !!cle && vise(liste, cle);

/** Infraction relevée contre la personne morale elle-même, et non contre son dirigeant ou à son sujet. */
export const personneMorale = (d: { qualification: string; definition: string; repression?: string }) =>
  /PAR (?:UNE |DES )?PERSONNES? MORALE/.test(d.qualification) || (/PERSONNE MORALE/.test(d.qualification) && parseRefs(`${d.definition} ${d.repression ?? ""}`).some((a) => a.key === "C.PENAL:121-2"));

/** Infractions de l'article 706-47 et crimes contre l'humanité : l'article 706-55 (1° et 2°) les vise sans numéro d'article. */
const SANS_NUMERO = "222-23 à 222-26-1, 222-27 à 222-33, 225-12-1, 225-12-2, 227-22, 227-22-1, 227-23, 227-24, 227-24-1, 227-25 à 227-27-2, 227-28-3, 211-1 à 212-3";

export interface TextesMesures { adn?: string; sansInterception?: string; organisee?: string; repression?: { key: string; texte: string }[] }
interface Sujet { nature: Nature; classe: number; qualification: string; definition: string; repression?: string }

function gardeAVue(d: Sujet, peine: Peine | undefined, textes: TextesMesures, principal?: string): Mesure {
  const nom = "Garde à vue", article = "C.P.P:62-2", non = (detail: string): Mesure => ({ nom, statut: "non", mot: "Non", detail, article });
  const organisee = textes.organisee && dans(textes.organisee, principal) ? ". Régime de la criminalité organisée possible (art. 706-88)" : "";
  const oui = (detail: string): Mesure => ({ nom, statut: "possible", mot: "Possible", detail: `${detail}${organisee}. Décision d'un officier de police judiciaire`, article });
  if (d.nature === "contravention") return non("Réservée aux crimes et aux délits punis d'emprisonnement");
  if (d.nature === "crime") return oui("Crime. 24 heures, prolongeables de 24 heures");
  const lue = emprisonnement({ qualification: d.qualification, repression: d.repression ?? "" }, textes.repression ?? []), duree = mois(peine);
  const prison = duree ? true : peine && !lue?.prison ? false : lue?.prison, longue = duree ? duree >= 12 : lue?.prolongeable;
  if (prison) return oui(`Délit puni d'emprisonnement. 24 heures${longue ? ", prolongeables de 24 heures" : longue === false ? ", sans prolongation : peine inférieure à un an" : ", prolongeables de 24 heures si la peine encourue est d'un an au moins"}`);
  if (prison === false) return non(lue?.recidive ? "Délit puni d'une amende seule. Possible en récidive : l'emprisonnement est alors encouru" : "Délit puni sans emprisonnement");
  return { nom, statut: "verifier", mot: "Selon le cas", detail: "Possible si le délit est puni d'emprisonnement. L'article qui fixe la peine n'est pas publié dans la base officielle des textes", article };
}

function adn(d: Sujet, def: string[], liste: string): Mesure {
  const nom = "ADN (FNAEG)", article = "C.P.P:706-55", vises = def.filter((k) => vise(liste, k) || dans(SANS_NUMERO, k));
  if (d.nature === "contravention") return { nom, statut: "non", mot: "Non", detail: "Fichier réservé à une liste de crimes et de délits", article };
  if (!vises.length) return { nom, statut: "non", mot: "Non", detail: "Aucun article de définition ne figure dans la liste des infractions concernées", article };
  const cas = (detail: string): Mesure => ({ nom, statut: "possible", mot: "Selon le cas", detail, article });
  // L'article visé n'est pas le premier : il définit l'infraction (« Possible ») ou n'est cité que par renvoi (« Non »).
  if (!vises.includes(def[0]) && !MEMES_FAITS.test(def[0]) && !(def[0] === "C.PENAL:434-30" && !def.includes("C.PENAL:434-29"))) return { nom, statut: "non", mot: "Non", detail: `La liste vise l'article ${numero(vises[0])}, cité ici par renvoi seulement`, article };
  if (dans("321-1 à 321-7, 324-1 à 324-6", def[0])) return cas("Seulement si le bien provient d'une infraction des 1° à 5° de la liste : vol, escroquerie, stupéfiants, violences, armes");
  if (def[0] === "C.ENVIR:L415-3" && !/L\.415-3 (?:§I )?(?:AL\.\d+ )?[123]°/.test(d.definition)) return { nom, statut: "non", mot: "Non", detail: "La liste ne vise que les 1° à 3° de l'article L. 415-3", article };
  return { nom, statut: "possible", mot: "Possible", detail: "Infraction de la liste. Conservation s'il existe des indices graves ou concordants ; sur simple soupçon, comparaison sans conservation", article };
}
/**
 * Articles qui reprennent une infraction de la liste avec une circonstance ou une peine propre : violences sur un capitaine,
 * vols et dégradations en forêt, trahison en temps de guerre, mendicité de mineur, traite, vecteurs d'armes.
 */
const MEMES_FAITS = /^(?:C\.TRANSPORTS:L5531-8|C\.FORESTIER:L163-(?:7|8|10|11|13)|C\.J\.M:L33[12]-\d+|C\.TRAVAIL:L4741-8|C\.PENAL:225-4-5|LOI 43-374 DU 06\/07\/1943:6|C\.DEFENSE:L2339-14)$/;
const numero = (cle: string) => cle.split(":")[1].replace(/^([LRD])/, "$1. ");

export function mesures(d: Sujet, peine: Peine | undefined, textes: TextesMesures): Mesure[] {
  if (d.nature === "autre") return [];
  const contravention = d.nature === "contravention", def = parseRefs(d.definition).map((a) => a.key), out: Mesure[] = [];
  if (personneMorale(d)) {
    const detail = "Fiche réservée à la personne morale. Pour son dirigeant, relever l'infraction commise par une personne physique";
    out.push({ nom: "Garde à vue", statut: "non", mot: "Sans objet", detail, article: "C.P.P:62-2" }, { nom: "Empreintes, photo, ADN", statut: "non", mot: "Sans objet", detail: "Relevés faits sur une personne physique", article: "C.P.P:55-1" });
    return out;
  }
  out.push(gardeAVue(d, peine, textes, def[0]));
  const indices = "S'il existe des indices graves ou concordants contre la personne";
  if (!contravention) out.push({ nom: "Empreintes (FAED)", statut: "possible", mot: "Possible", detail: `${indices} et si son identification certaine est nécessaire`, article: "C.P.P:R40-38-2" });
  if (!contravention) out.push({ nom: "Photo (TAJ)", statut: "possible", mot: "Possible", detail: indices, article: "C.P.P:R40-25" });
  else if (d.classe === 5) {
    const oui = def.some(tajCinquieme);
    out.push({ nom: "Photo (TAJ)", statut: oui ? "possible" : "non", mot: oui ? "Possible" : "Non", detail: oui ? `Contravention citée par la liste du fichier. ${indices}` : "Contravention absente de la liste du fichier", article: "C.P.P:R40-25" });
  }
  if (textes.adn) out.push(adn(d, def, textes.adn));
  if (def.includes("C.ROUTE:L121-2")) out.push({ nom: "Constat sans interception", statut: "possible", mot: "Possible", detail: "Le titulaire de la carte grise est responsable pécuniairement, sauf s'il prouve la force majeure ou permet d'identifier l'auteur", article: "C.ROUTE:L121-2" });
  else if (textes.sansInterception && def.some((k) => k.startsWith("C.ROUTE:"))) {
    const oui = def.some((k) => k.startsWith("C.ROUTE:") && !/:L211-[12]$/.test(k) /* la liste vise ces numéros au code des assurances */ && routeCitee(textes.sansInterception!, k.slice(8)));
    const partiel = oui && !def.includes("C.ROUTE:L121-3") && Object.entries(R121_6_PARTIEL).some(([k, re]) => def.includes(`C.ROUTE:${k}`) && !re.test(`${d.definition} ${d.repression ?? ""}`));
    out.push(/^C\.ROUTE:R121-[1-5]$/.test(def[0] ?? "") ? { nom: "Constat sans interception", statut: "non", mot: "Non", detail: "L'infraction vise l'employeur, le commettant ou le donneur d'ordre", article: "C.ROUTE:R121-6" }
      : partiel ? { nom: "Constat sans interception", statut: "non", mot: "Non", detail: "La liste vise un autre paragraphe de l'article cité : le conducteur doit être identifié", article: "C.ROUTE:R121-6" }
      : oui ? { nom: "Constat sans interception", statut: "possible", mot: "Possible", detail: "Article cité par la liste : le titulaire de la carte grise est redevable de l'amende", article: "C.ROUTE:R121-6" }
      : { nom: "Constat sans interception", statut: "non", mot: "Non", detail: "Article absent de la liste : le conducteur doit être identifié", article: "C.ROUTE:R121-6" });
  }
  return out;
}
/** R40-25, 1° : R. 625-1 à 3, 625-7, 625-9, 635-1, 635-3 à 5, 645-1, 645-2 et 645-5 à 15 du code pénal. */
const tajCinquieme = (cle: string) => /^C\.PENAL:R(625-[12379]|635-[1345]|645-([125-9]|1[0-5]))$/.test(cle);
/** Articles dont R121-6 ne retient qu'un paragraphe ou un alinéa, tel que la liste NATINF le cite. */
const R121_6_PARTIEL: Record<string, RegExp> = { "R412-7": /R\.412-7 §II\b/, "R412-9": /R\.412-9 (?:AL\.\d+, ?)*AL\.7/, "R417-10": /R\.417-10 §II 9°/, "R422-3": /R\.422-3 §(?:I|II|III)\b/, "R312-4": /R\.312-4 [^A]*§VII\b/, "R318-3": /R\.318-3 [^R]*AL\.2\b/ };
/** R121-6 ne vise que le code de la route, sauf mention contraire du code des assurances. */
const routeCitee = (texte: string, numero: string) => new RegExp(`${numero[0]}\\. ?${numero.slice(1)}(?![-\\d])`).test(texte);

/** Articles dont les délits et les crimes suivent un délai particulier (art. 7, 8, 706-16, 706-26, 706-47 et 706-167 CPP). */
const LONGS = {
  imprescriptible: "211-1 à 212-3",
  crimes30: "214-1 à 214-4, 221-12, 222-34 à 222-40, 421-1 à 421-6, 461-1 à 461-31",
  crimesMineurs: "221-1 à 221-4, 222-1 à 222-6, 222-10, 222-23 à 222-26, 225-4-1 à 225-4-4, 225-7-1",
  delits20: "222-34 à 222-40, 421-1 à 421-6, 461-1 à 461-31",
  apologie: "421-2-5 à 421-2-5-2",
  mineurs20: "222-12, 222-29-1, 227-26",
  mineurs10: "222-26-1, 222-27 à 222-33, 223-15-2, 223-15-3, 225-4-1 à 225-4-4, 225-7, 225-7-1, 225-12-1, 225-12-2, 227-22, 227-22-1, 227-23, 227-24, 227-24-1, 227-25 à 227-27-2, 227-28-3",
  armes: "L1333-9, L1333-11, L1333-13-1 à L1333-13-6, L1333-14, L2341-1, L2341-2, L2341-4, L2341-5, L2342-57 à L2342-61, L2339-14 à L2339-16 du code de la défense",
};
/** Art. L. 114 du code électoral. */
const ELECTORAL = /^C\.ELECTORAL:L(?:86|87|9[1-9]|10[0-4]|10[6-8]|113)$/;
const PRESSE = "LOI DU 29/07/1881:";
/** Délits de presse portés à un an par l'article 65-3 : art. 24, 24 bis, 32 (al. 2 et 3) et 33 (al. 3 et 4). */
const PRESSE_UN_AN = /ART\.24(?:-BIS)?\b|ART\.32 AL\.[234]|ART\.33 AL\.[345]/;
/** Le délai court à partir de la découverte du dommage. */
const DOMMAGE = /^C\.ENVIR:L(?:216-6|231-[123]|432-2)$/;

/** Délai de l'action publique, avec son point de départ. */
export function prescription(d: Sujet): [detail: string, article: string] {
  const def = parseRefs(d.definition).map((a) => a.key), p = def[0], mineur = /MINEURE?S?\b|ENFANTS?\b/.test(d.qualification);
  if (d.nature === "contravention") return ["1 an à partir des faits", "C.P.P:9"];
  const crime = d.nature === "crime", base = crime ? "20 ans" : "6 ans", article = crime ? "C.P.P:7" : "C.P.P:8";
  const fin = ` à partir des faits. Infraction occulte ou dissimulée : à partir de sa découverte, ${crime ? 30 : 12} ans au plus après les faits (art. 9-1)`;
  const majorite = (ans: number, autrement = base): [string, string] => [mineur ? `${ans} ans à partir de la majorité de la victime` : `${autrement} à partir des faits. Victime mineure : ${ans} ans à partir de sa majorité`, article];
  if (dans(LONGS.imprescriptible, p)) return ["Imprescriptible", "C.P.P:7"];
  if (def.some((k) => k.startsWith(PRESSE)) && !p?.startsWith("C.PENAL:")) return PRESSE_UN_AN.test(d.definition) ? ["1 an à partir des faits : délit de presse", `${PRESSE}65-3`] : ["3 mois à partir des faits : délit de presse", `${PRESSE}65`];
  if (def.some((k) => ELECTORAL.test(k))) return ["6 mois à partir de la proclamation du résultat de l'élection", "C.ELECTORAL:L114"];
  if (crime) {
    if (dans(LONGS.crimes30, p) || dans(LONGS.armes, p)) return ["30 ans à partir des faits", article];
    if (dans(LONGS.crimesMineurs, p)) return majorite(30);
    if (p === "C.PENAL:450-1") return ["20 ans à partir des faits. 30 ans si l'association prépare un trafic de stupéfiants", article];
    return [base + fin, article];
  }
  if (dans(LONGS.delits20, p) && !dans(LONGS.apologie, p)) return ["20 ans à partir des faits", article];
  if (dans(LONGS.armes, p)) return ["6 ans à partir des faits. 20 ans si dix ans d'emprisonnement sont encourus", article];
  if (dans(LONGS.mineurs20, p)) return majorite(20);
  if (dans(LONGS.mineurs10, p)) return majorite(10);
  if (/^C\.PENAL:450-1(?:-1)?$/.test(p ?? "")) return ["6 ans à partir des faits. 20 ans si un trafic de stupéfiants est préparé", article];
  if (p === "C.PENAL:434-3") return ["6 ans à partir des faits. À partir de la majorité de la victime mineure : 10 ans pour une agression ou une atteinte sexuelle non signalée, 20 ans pour un viol", article];
  if (DOMMAGE.test(p ?? "")) return ["6 ans à partir de la découverte du dommage", p!];
  return [base + fin, article];
}

/** Juridiction et prescription des poursuites. */
export const regles = (d: Sujet): [string, string, string][] => {
  const juridiction = { crime: ["Cour d'assises ou cour criminelle départementale", "C.P.P:231"], delit: ["Tribunal correctionnel", "C.P.P:381"], contravention: ["Tribunal de police", "C.P.P:521"] };
  return d.nature === "autre" ? [] : [["Juridiction", ...juridiction[d.nature]] as [string, string, string], ["Prescription", ...prescription(d)]];
};
