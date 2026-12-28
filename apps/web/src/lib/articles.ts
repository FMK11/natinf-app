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
    for (const numero of pending) {
      const key = `${code ?? label}:${numero}`;
      out.set(key, { key, code, codeName: label, numero });
    }
    pending = [];
  };
  const matches = [...raw.matchAll(ART_RE)];
  matches.forEach((m, i) => {
    pending.push(normNum(m[1]));
    const between = raw.slice(m.index + m[0].length, matches[i + 1]?.index ?? raw.length);
    // Une virgule finale signifie que la liste d'articles continue.
    if (!/,\s*$/.test(between)) flush(between.replace(/^(?:[\s,]*(?:§\S+|AL\.\d+|\d+°|[A-Z]\)))+/, ""));
  });
  return [...out.values()];
}

export const SHARDS = 128;
export function shardOf(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % SHARDS;
}
