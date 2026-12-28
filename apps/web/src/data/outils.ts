import { REGLES, sources } from "./regles.ts";

/** Articles de loi sur lesquels reposent les outils. La veille compare leur texte à la version vérifiée. */
export const ARRETES: Record<string, string> = {
  JORFTEXT000020777051: "ARRETE-RADARS", // arrêté du 4 juin 2009, cinémomètres
  JORFTEXT000000420869: "ARRETE-ETHYLOMETRES", // arrêté du 8 juillet 2003
  JORFTEXT000000171443: "ARRETE-CT-LEGERS", // arrêté du 18 juin 1991, véhicules de 3,5 t au plus
  JORFTEXT000047873395: "ARRETE-N2O", // arrêté du 19 juillet 2023, protoxyde d'azote vendu aux particuliers
  JORFTEXT000020237165: "ARRETE-IMMAT", // arrêté du 9 février 2009, modalités d'immatriculation
  JORFTEXT000025803494: "ARRETE-PERMIS", // arrêté du 20 avril 2012, délivrance et validité du permis de conduire
  JORFTEXT000048242538: "ARRETE-CT-L", // arrêté du 23 octobre 2023, deux-roues, trois-roues et quadricycles
};

export const SOURCES = {
  vitesse: ["ARRETE-RADARS:6", "C.ROUTE:R413-14", "C.ROUTE:L413-1", "C.ROUTE:L223-2", "C.ROUTE:R223-1", "C.ROUTE:L224-1", "C.ROUTE:L224-2"],
  alcoolemie: ["ARRETE-ETHYLOMETRES:15", "C.ROUTE:R234-1", "C.ROUTE:L234-1", "C.ROUTE:L234-2", "C.ROUTE:L223-2", "C.ROUTE:R223-1", "C.ROUTE:L224-1", "C.ROUTE:L224-2"],
  retention: ["C.ROUTE:L224-1", "C.ROUTE:L224-2", "C.ROUTE:R224-19-1", "C.ROUTE:L232-4", "C.ROUTE:R412-6-1"],
  controleTechnique: ["C.ROUTE:R323-1", "C.ROUTE:R323-3", "C.ROUTE:R323-6", "C.ROUTE:R323-22", "C.ROUTE:R323-23", "C.ROUTE:R323-24", "C.ROUTE:R323-25", "C.ROUTE:R323-26", "C.ROUTE:R323-27", "ARRETE-CT-LEGERS:2", "ARRETE-CT-LEGERS:4", "ARRETE-CT-LEGERS:7", "ARRETE-CT-LEGERS:ANNEXEVIII", "ARRETE-CT-L:3", "ARRETE-CT-L:7", "ARRETE-CT-L:43"],
  categories: ["C.ROUTE:R311-1", "C.ROUTE:R221-4", "C.ROUTE:R221-8"],
  carteGrise: ["ARRETE-IMMAT:ANNEXEIII", "ARRETE-IMMAT:ANNEXEV", "ARRETE-IMMAT:ANNEXEVI", "ARRETE-IMMAT:8", "ARRETE-IMMAT:9", "ARRETE-IMMAT:ANNEXEIX", "C.ROUTE:R233-1", "C.ROUTE:R322-1", "C.ROUTE:R322-3", "C.ROUTE:R322-4", "C.ROUTE:R322-5", "C.ROUTE:R322-7", "C.ROUTE:R322-8", "C.ROUTE:R322-10", "C.ROUTE:R412-1-1"],
  mentionsPermis: ["ARRETE-PERMIS:ANNEXEI", "ARRETE-PERMIS:4", "ARRETE-PERMIS:7", "ARRETE-PERMIS:8", "C.ROUTE:R221-1-1", "C.ROUTE:R233-1", "C.ROUTE:R413-5"],
  prescription: ["C.P.P:7", "C.P.P:8", "C.P.P:9", "C.P.P:9-1", "C.P.P:9-2", "C.P.P:9-3", "C.P.P:706-26", "C.PENAL:133-2", "C.PENAL:133-3", "C.PENAL:133-4"],
  enquete: ["C.P.P:53", "C.P.P:56", "C.P.P:57", "C.P.P:59", "C.P.P:76", "C.P.P:78-2", "C.P.P:78-2-2", "C.P.P:78-2-3", "C.P.P:78-2-4", "C.P.P:78-3", "C.P.P:94", "C.P.P:96", "C.P.P:706-89"],
  delais: ["C.P.P:63", "C.P.P:63-1", "C.P.P:77", "C.P.P:706-88", "C.P.P:145-1", "C.P.P:145-2", "C.P.P:380-9", "C.P.P:489", "C.P.P:491", "C.P.P:492", "C.P.P:498", "C.P.P:500", "C.P.P:547", "C.P.P:568", "C.P.P:801", "C.P.P:529-1", "C.P.P:529-2", "C.P.P:530"],
  amendes: ["C.PENAL:131-13", "C.P.P:R48-1", "C.P.P:R49", "C.P.P:R49-7", "C.P.P:529-7", "C.P.P:529-8", "C.P.P:R49-8-5", "C.P.P:R49-9", "C.P.P:R49-10", "C.P.P:R49-11"],
} as const;

/**
 * Changements déjà votés, relus et préparés dans l'app par des règles datées : la veille se tait jusqu'à ce jour,
 * puis tant que le texte publié est bien celui qui a été relu (empreinte sans les espaces). Autre date ou autre texte : elle alerte.
 */
export const PREPARES: Record<string, { des: string; empreinte: string }> = {
  "C.SANTE.PUB:L3611-3": { des: "2027-02-01", empreinte: "b425240db8c5fe6a" }, // regles.ts, « gaz-hilarant »
};

export type Outil = keyof typeof SOURCES;

/** Articles sur lesquels reposent les mesures affichées sur chaque fiche (lib/mesures.ts). */
export const SOURCES_MESURES = ["C.P.P:55-1", "C.P.P:62-2", "C.P.P:67", "C.P.P:231", "C.P.P:380-16", "C.P.P:381", "C.P.P:521", "C.P.P:706-55", "C.P.P:R40-25", "C.P.P:R40-38-2", "C.ROUTE:R121-6", "C.P.P:706-16", "C.P.P:706-47", "C.P.P:706-54", "C.P.P:706-167", "C.P.P:706-73", "C.P.P:495-17", "C.J.M:L211-12", "C.J.M:L211-13", "C.ELECTORAL:L114", "LOI DU 29/07/1881:65", "LOI DU 29/07/1881:65-3"] as const;

/** Articles sur lesquels reposent les mesures routières de chaque fiche (lib/route.ts). */
export const SOURCES_ROUTE = ["C.ROUTE:L121-2", "C.ROUTE:L121-3", "C.ROUTE:L223-1", "C.ROUTE:L223-2", "C.ROUTE:L232-3", "C.ROUTE:L232-4", "C.ROUTE:R413-14", "C.ROUTE:L224-1", "C.ROUTE:L224-2", "C.ROUTE:R224-19-1", "C.ROUTE:L234-3", "C.ROUTE:L234-4", "C.ROUTE:L234-9", "C.ROUTE:L235-2", "C.ROUTE:L237-1", "C.ROUTE:L237-2", "C.ROUTE:L325-1", "C.ROUTE:L325-1-1", "C.ROUTE:L325-1-2", "C.ROUTE:L325-2"] as const;

/** Articles sur lesquels reposent les durées et les droits du module Garde à vue (lib/gav.ts). */
export const SOURCES_GAV = ["C.P.P:62-2", "C.P.P:63", "C.P.P:63-1", "C.P.P:63-2", "C.P.P:63-3", "C.P.P:63-3-1", "C.P.P:63-4", "C.P.P:63-4-1", "C.P.P:63-4-2", "C.P.P:64", "C.P.P:706-73", "C.P.P:706-73-1", "C.P.P:706-88", "C.P.P:706-88-1", "C.P.P:706-88-2", "C.P.P:706-88-3", "C.P.P:803-6",
  ...["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"].map((n) => `C.J.P.M:L413-${n}`)];

export const ARTICLES_OUTILS: string[] = [...new Set([...Object.values(SOURCES).flat(), ...SOURCES_MESURES, ...SOURCES_ROUTE, ...SOURCES_GAV, ...Object.keys(REGLES).flatMap(sources)])];
