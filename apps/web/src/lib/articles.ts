/** Références d'articles telles qu'écrites dans le fichier NATINF, ex. « ART.L.234-1 §I AL.1 C.ROUTE. » */

export const CODES: Record<string, string> = {
  "C.PENAL": "Code pénal",
  "C.P.P": "Code de procédure pénale",
  "C.ROUTE": "Code de la route",
  "C.ENVIR": "Code de l'environnement",
  "C.TRANSPORTS": "Code des transports",
  "C.SANTE.PUB": "Code de la santé publique",
  "C.RURAL": "Code rural et de la pêche maritime",
  "C.TRAVAIL": "Code du travail",
  "C.CONSOMMAT": "Code de la consommation",
  "C.S.I": "Code de la sécurité intérieure",
  "C.DEFENSE": "Code de la défense",
  "C.DOUANES": "Code des douanes",
  "C.COMMERCE": "Code de commerce",
  "C.CONSTRUCT": "Code de la construction et de l'habitation",
  "C.SPORT": "Code du sport",
  "C.M.F": "Code monétaire et financier",
  "C.FORESTIER": "Code forestier (nouveau)",
  "C.PROPR.INT": "Code de la propriété intellectuelle",
  "C.URBANISME": "Code de l'urbanisme",
  "C.J.P.M": "Code de la justice pénale des mineurs",
  "C.J.M": "Code de justice militaire (nouveau)",
  "C.PATRIMOINE": "Code du patrimoine",
  "C.ELECTORAL": "Code électoral",
  "C.G.I": "Code général des impôts",
  "C.E.S.E.D.A": "Code de l'entrée et du séjour des étrangers et du droit d'asile",
  "C.G.C.T": "Code général des collectivités territoriales",
  "C.TOURISME": "Code du tourisme",
  "C.MINIER": "Code minier (nouveau)",
  "C.A.S.F": "Code de l'action sociale et des familles",
  "C.SECU.SOC": "Code de la sécurité sociale",
  "C.CIVIL": "Code civil",
  "C.ASSURANCES": "Code des assurances",
  "C.EDUCATION": "Code de l'éducation",
  "C.I.B.S": "Code des impositions sur les biens et services",
  "C.ENERGIE": "Code de l'énergie",
  "C.RECHERCHE": "Code de la recherche",
  "C.CINEMA": "Code du cinéma et de l'image animée",
  "C.MUTUALITE": "Code de la mutualité",
  "C.SERV.NAT": "Code du service national",
  "C.VOIRIE.R": "Code de la voirie routière",
  "C.P&CE": "Code des postes et des communications électroniques",
  "C.G.F.P": "Code général de la fonction publique",
  "C.G.P.P.P": "Code général de la propriété des personnes publiques",
  "C.ARTISANAT": "Code de l'artisanat",
  "C.J.A": "Code de justice administrative",
  "C.J.F": "Code des juridictions financières",
  "C.P.C.EX": "Code des procédures civiles d'exécution",
  "C.PENS.CIV": "Code des pensions civiles et militaires de retraite",
};

export interface ArticleRef {
  /** Identifiant stable, ex. « C.ROUTE:R413-14 » */
  key: string;
  code: string | null;
  codeName: string;
  numero: string;
}

export const normNum = (s: string) =>
  s.toUpperCase().replace(/[.\s*]/g, "").replace(/-(?=(?:BIS|TER|QUATER|QUINQUIES|SEXIES|SEPTIES|OCTIES|NONIES|DECIES)|[A-Z]$)/g, "");

/** Fautes de saisie de la liste NATINF : le code pénal n'a pas d'article en « L. ». */
const CORRIGES: Record<string, string> = { "C.PENAL:L513-1": "C.DOUANES", "C.PENAL:L454-1": "C.CONSOMMAT", "C.PENAL:L454-4": "C.CONSOMMAT" };

/** Articles que la liste NATINF cite sous un numéro qui n'est pas celui de la base officielle : la provocation à l'inhalation de protoxyde. */
const RENUMEROTES: Record<string, string> = { "C.SANTE.PUB:L3611-4-1": "L3611-5" };

const CODE_RE = new RegExp(
  `(?<![A-Z.])(${Object.keys(CODES).sort((a, b) => b.length - a.length).map((c) => c.replace(/\./g, "\\.")).join("|")})(?![A-Z])`,
);
// Un groupe = une suite d'articles suivie du texte auquel ils appartiennent.
const ART_RE = /ART\.\s*((?:[LRDA]\.?\s?O?\.?\s?\*?)?\d+(?:-\d+)*(?:-[A-Z]\b)?(?:[ -](?:BIS|TER|QUATER|QUINQUIES|SEXIES|SEPTIES|OCTIES|NONIES|DECIES)\b(?: [A-Z]\b)?)?)/g;

/**
 * Le code est écrit après la liste des articles qu'il couvre :
 * « ART.434-10 AL.1 C.PENAL. ART.L.231-1 C.ROUTE. »
 */
export function parseRefs(raw: string | null | undefined): ArticleRef[] {
  if (!raw) return [];
  const out = new Map<string, ArticleRef>();
  let pending: string[] = [];
  const flush = (tail: string) => {
    const code = tail.match(CODE_RE)?.[1] ?? null;
    const label = code ? CODES[code] : tail.replace(/^[\s,.]+|[\s.]+$/g, "");
    for (const cite of pending) {
      const numero = RENUMEROTES[`${code}:${cite}`] ?? cite;
      const juste = CORRIGES[`${code}:${numero}`], key = `${juste ?? code ?? label}:${numero}`;
      out.set(key, { key, code: juste ?? code, codeName: juste ? CODES[juste] : label, numero });
    }
    pending = [];
  };
  const matches = [...raw.matchAll(ART_RE)];
  matches.forEach((m, i) => {
    pending.push(normNum(m[1]));
    const between = raw.slice(m.index + m[0].length, matches[i + 1]?.index ?? raw.length);
    // Une virgule finale signifie que la liste d'articles continue.
    if (!/,\s*$/.test(between) || CODE_RE.test(between)) flush(between.replace(/^(?:[\s,]*(?:§\S+|AL\.\d+|\d+°|[A-Z]\)))+/, ""));
  });
  return [...out.values()];
}

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/** Titre officiel d'une loi, d'une ordonnance ou d'un décret, écrit comme dans la liste NATINF : « LOI 88-227 DU 11/03/1988 ». */
export function sigleTexte(titre: string): string | null {
  const m = /^(loi|ordonnance|décret)(?: organique)?(?: ?-?loi)?\s*(?:n[°o]\s*(\d+-\d+))?\s*du (\d{1,2})(?:er)? ([a-zéû]+) (\d{4})/i.exec(titre.replace(/\s+/g, " "));
  const mois = m ? MOIS.indexOf(m[4].toLowerCase()) + 1 : 0;
  if (!m || !mois) return null;
  const type = /organique/i.test(m[0]) ? "LOI-ORG" : { l: "LOI", o: "ORD", d: "DECRET" }[m[1][0].toLowerCase()];
  return `${type}${m[2] ? ` ${m[2]}` : ""} DU ${m[3].padStart(2, "0")}/${String(mois).padStart(2, "0")}/${m[5]}`;
}
export const ARRETES_NOMS: Record<string, string> = { "ARRETE-RADARS": "Arrêté du 4 juin 2009, cinémomètres", "ARRETE-ETHYLOMETRES": "Arrêté du 8 juillet 2003, éthylomètres", "ARRETE-CT-LEGERS": "Arrêté du 18 juin 1991, contrôle technique", "ARRETE-CT-L": "Arrêté du 23 octobre 2023, contrôle technique", "ARRETE-IMMAT": "Arrêté du 9 février 2009, immatriculation", "ARRETE-PERMIS": "Arrêté du 20 avril 2012, permis de conduire", "ARRETE-N2O": "Arrêté du 19 juillet 2023, protoxyde d'azote" };

/** « art. L. 3611-4 du code de la santé publique » */
export function reference(key: string): string {
  const i = key.lastIndexOf(":"), code = CODES[key.slice(0, i)], arrete = ARRETES_NOMS[key.slice(0, i)];
  if (arrete) return `art. ${key.slice(i + 1)}, ${arrete[0].toLowerCase()}${arrete.slice(1).split(",")[0]}`;
  return `art. ${key.slice(i + 1).replace(/^([LRD])/, "$1. ")} du ${code[0].toLowerCase()}${code.slice(1)}`;
}

/** Texte hors code dont la base LEGI donne les articles. */
export const estLoi = (key: string) => /^(?:LOI(?:-ORG)?|ORD|DECRET) (?:\d+-\d+ )?DU \d\d\/\d\d\/\d{4}:/.test(key);

export const SHARDS = 128;
export function shardOf(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % SHARDS;
}
