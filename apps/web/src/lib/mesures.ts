import { parseRefs } from "./articles.ts";
import type { Peine } from "./peines.ts";
import type { Nature } from "./types.ts";

/* Mesures déduites des textes surveillés par la veille (SOURCES_MESURES). Au moindre doute : « À vérifier ». */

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

export function mesures(d: { nature: Nature; classe: number; definition: string; repression?: string }, peine: Peine | undefined, textes: { adn?: string; sansInterception?: string }): Mesure[] {
  if (d.nature === "autre") return [];
  const crime = d.nature === "crime", delit = d.nature === "delit", contravention = d.nature === "contravention";
  const def = parseRefs(d.definition).map((a) => a.key), duree = mois(peine);
  const out: Mesure[] = [];

  out.push(crime ? { nom: "Garde à vue", statut: "possible", mot: "Possible", detail: "Crime. 24 heures, prolongeables de 24 heures. Décision d'un officier de police judiciaire", article: "C.P.P:62-2" }
    : contravention ? { nom: "Garde à vue", statut: "non", mot: "Non", detail: "Réservée aux crimes et aux délits punis d'emprisonnement", article: "C.P.P:62-2" }
    : duree ? { nom: "Garde à vue", statut: "possible", mot: "Possible", detail: `Délit puni d'emprisonnement. 24 heures${duree >= 12 ? ", prolongeables de 24 heures" : ", sans prolongation : peine inférieure à un an"}. Décision d'un officier de police judiciaire`, article: "C.P.P:62-2" }
    : peine ? { nom: "Garde à vue", statut: "non", mot: "Non", detail: "Délit puni d'une amende seule", article: "C.P.P:62-2" }
    : { nom: "Garde à vue", statut: "verifier", mot: "À vérifier", detail: "Possible seulement si le délit est puni d'emprisonnement : lire l'article de répression", article: "C.P.P:62-2" });

  if (!contravention) out.push({ nom: "Empreintes (FAED)", statut: "possible", mot: "Possible", detail: "Personne soupçonnée d'un crime ou d'un délit", article: "C.P.P:R40-38-2" });
  if (!contravention) out.push({ nom: "Photo (TAJ)", statut: "possible", mot: "Possible", detail: "Fichier ouvert aux crimes et aux délits", article: "C.P.P:R40-25" });
  else if (d.classe === 5) {
    const oui = def.some(tajCinquieme);
    out.push({ nom: "Photo (TAJ)", statut: oui ? "possible" : "non", mot: oui ? "Possible" : "Non", detail: oui ? "Contravention de 5e classe citée par la liste du fichier" : "Contravention absente de la liste du fichier", article: "C.P.P:R40-25" });
  }
  if (textes.adn) {
    const oui = !contravention && def.some((k) => vise(textes.adn!, k));
    out.push(oui ? { nom: "ADN (FNAEG)", statut: "possible", mot: "Possible", detail: "Article de définition cité par la liste des infractions concernées", article: "C.P.P:706-55" }
      : { nom: "ADN (FNAEG)", statut: contravention ? "non" : "verifier", mot: contravention ? "Non" : "Non relevé", detail: contravention ? "Fichier réservé à une liste de crimes et de délits" : "Article de définition absent de la liste chiffrée. Les infractions sexuelles de l'article 706-47 y entrent aussi", article: "C.P.P:706-55" });
  }
  if (def.includes("C.ROUTE:L121-2")) out.push({ nom: "Constat sans interception", statut: "possible", mot: "Possible", detail: "Le titulaire de la carte grise est responsable pécuniairement, sauf s'il prouve la force majeure ou permet d'identifier l'auteur", article: "C.ROUTE:L121-2" });
  else if (textes.sansInterception && def.some((k) => k.startsWith("C.ROUTE:"))) {
    const oui = def.some((k) => k.startsWith("C.ROUTE:") && routeCitee(textes.sansInterception!, k.slice(8)));
    const partiel = oui && !def.includes("C.ROUTE:L121-3") && Object.entries(R121_6_PARTIEL).some(([k, re]) => def.includes(`C.ROUTE:${k}`) && !re.test(`${d.definition} ${d.repression ?? ""}`));
    out.push(partiel ? { nom: "Constat sans interception", statut: "verifier", mot: "À vérifier", detail: "La liste ne vise qu'une partie de l'article cité : comparer les paragraphes", article: "C.ROUTE:R121-6" }
      : oui ? { nom: "Constat sans interception", statut: "possible", mot: "Possible", detail: "Article cité par la liste : le titulaire de la carte grise est redevable de l'amende", article: "C.ROUTE:R121-6" }
      : { nom: "Constat sans interception", statut: "verifier", mot: "Non relevé", detail: "Article absent de la liste : le conducteur doit être identifié", article: "C.ROUTE:R121-6" });
  }
  return out;
}
/** R40-25, 1° : R. 625-1 à 3, 625-7, 625-9, 635-1, 635-3 à 5, 645-1, 645-2 et 645-5 à 15 du code pénal. */
const tajCinquieme = (cle: string) => /^C\.PENAL:R(625-[12379]|635-[1345]|645-([125-9]|1[0-5]))$/.test(cle);
/** Articles dont R121-6 ne retient qu'un paragraphe ou un alinéa, tel que la liste NATINF le cite. */
const R121_6_PARTIEL: Record<string, RegExp> = { "R412-7": /R\.412-7 §II\b/, "R412-9": /R\.412-9 (?:AL\.\d+, ?)*AL\.7/, "R417-10": /R\.417-10 §II 9°/, "R422-3": /R\.422-3 §(?:I|II|III)\b/, "R312-4": /R\.312-4 [^A]*§VII\b/, "R318-3": /R\.318-3 [^R]*AL\.2\b/ };
/** R121-6 ne vise que le code de la route, sauf mention contraire du code des assurances. */
const routeCitee = (texte: string, numero: string) => new RegExp(`${numero[0]}\\. ?${numero.slice(1)}(?![-\\d])`).test(texte);

/** Règles communes par nature : juridiction et prescription des poursuites. */
export const regles = (d: { nature: Nature }): [string, string, string][] => d.nature === "crime"
  ? [["Juridiction", "Cour d'assises ou cour criminelle départementale", "C.P.P:231"], ["Prescription", "20 ans, sauf régime particulier", "C.P.P:7"]]
  : d.nature === "delit" ? [["Juridiction", "Tribunal correctionnel", "C.P.P:381"], ["Prescription", "6 ans, sauf régime particulier", "C.P.P:8"]]
  : d.nature === "contravention" ? [["Juridiction", "Tribunal de police", "C.P.P:521"], ["Prescription", "1 an", "C.P.P:9"]] : [];
