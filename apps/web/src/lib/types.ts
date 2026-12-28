export type Nature = "contravention" | "delit" | "crime" | "autre";

/** [numéro, nature, classe (0 si sans objet), qualification, définie par, réprimée par] */
export type Row = [number, Nature, number, string, string, string];

export interface NatinfFile { version: string; titre: string; publieLe: string; rows: Row[] }

export interface Change { n: number; type: "ajout" | "modification" | "suppression"; q: string; champs?: string[] }
export interface ChangesFile { publieLe: string; changes: Change[] }

export interface Texte { id: string; debut: string; texte: string; /** Fin de vigueur déjà votée */ fin?: string; /** Date d'une version future déjà publiée */ next?: string }

/** Version passée d'un article, du `debut` inclus au `fin` exclu. */
export interface Ancien { id: string; debut: string; fin: string; texte: string }

export interface Alerte {
  /** « natinf » : fiche citée par l'app. « article » : texte de loi sur lequel s'appuie un outil. */
  type: "natinf" | "article";
  ref: string;
  message: string;
  /** Contenus de l'app concernés : mémentos, listes ou outils */
  usages: string[];
}
export interface VeilleFile { controleLe: string; natinfPublieLe: string; textesAu: string | null; verifieLe: string; alertes: Alerte[]; pannes?: { source: string; depuis: string }[] }

export interface CodesFile { controleLe: string; codes: { nom: string; modifieLe: string; octets: number; url: string }[] }
/** `termes` : le mot, puis le nom de sa page sur dictionnaire-juridique.com */
export interface DicoFile { controleLe: string; majLe: string; termes: [string, string][]; nouveaux: string[] }
