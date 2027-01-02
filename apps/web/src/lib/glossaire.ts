import type { TermeLoi } from "../data/glossaire.ts";
import type { Texte } from "./types.ts";

/** Passage de loi et identifiant Légifrance de l'article. */
export interface Loi { texte: string; id: string }
/** `sp` : titre, identifiant et texte, recopiés tels quels de Service-Public. `loi` : passage de LEGI par terme. */
export interface GlossaireFile { controleLe: string; sp: [string, string, string][]; nouveaux: string[]; loi: Record<string, Loi>; abr?: Abreviations }
/** Glossaire NATINF du ministère de la Justice : abréviation, libellé, groupe. */
export interface Abreviations { titre: string; lignes: [string, string, string][] }
export interface Entree { terme: string; cle?: string; loi?: Loi; codes: number[]; ssmsi?: string; sp: { id: string; texte: string }[]; neuf: boolean }

export const plat = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'").toLowerCase();

/** Passage officiel, mot pour mot. `undefined` si l'article a changé de rédaction. */
export function passage(t: TermeLoi, textes: Record<string, Texte>): Loi | undefined {
  if (!t.cle || !t.debut) return;
  const article = textes[t.cle], lignes = (article?.texte ?? "").split("\n").map((l) => l.trim()).filter(Boolean), i = lignes.findIndex((l) => l.startsWith(t.debut!));
  return i < 0 ? undefined : { texte: lignes.slice(i, i + (t.alineas ?? 1)).join("\n"), id: article.id };
}

const serre = (s: string) => plat(s).replace(/[^a-z0-9]/g, "");
/** Abréviations trouvées : l'abréviation d'abord (« cpp » trouve C.P.P), puis tous les mots dans le libellé. */
export function chercherAbr(lignes: Abreviations["lignes"], q: string): Abreviations["lignes"] {
  const s = serre(q), mots = plat(q).split(/\s+/).filter(Boolean);
  if (!s) return lignes;
  const rang = ([a, l]: [string, string, string]) => { const x = serre(a), y = plat(l); return x === s ? 0 : x.startsWith(s) ? 1 : mots.every((m) => y.split(/[^a-z0-9]+/).some((w) => w.startsWith(m))) ? 2 : 3; };
  return lignes.map((l) => [rang(l), l] as const).filter(([r]) => r < 3).sort((a, b) => a[0] - b[0]).map(([, l]) => l);
}

const OFFENSE = /^(infraction|délit|acte délictuel|acte illégal|crime)/i, FAIT = /^fait (de|d'|pour)/i;
/**
 * Codes d'un mot arrivé de Service-Public sans relecture : le libellé NATINF est ce mot, ou commence par lui quand la
 * définition décrit une infraction. Au moindre doute, aucun code. Cinq libellés au plus, les plus simples d'abord.
 */
export function codesDuMot(titre: string, definition: string, libelles: [number, string][], larges: string[]): number[] { // libellés déjà en minuscules sans accent
  const mot = plat(titre.replace(/\s*\(.*\)/, "")).trim();
  if (larges.some((l) => plat(l) === mot)) return [];
  const offense = OFFENSE.test(definition) || (mot.includes(" ") && FAIT.test(definition));
  return libelles.filter(([, l]) => l.startsWith(mot) && (l === mot || (offense && /^s?[ :,]/.test(l.slice(mot.length)))))
    .sort((a, b) => a[1].length - b[1].length || a[0] - b[0]).slice(0, 5).map(([n]) => n).sort((a, b) => a - b);
}

/** Une entrée par mot : la loi, puis les définitions de Service-Public qui portent le même titre. */
export function assembler(termes: TermeLoi[], ssmsi: [string, string][], g: GlossaireFile, codesSp: Record<string, number[]> = {}, larges: string[] = [], libelles: [number, string][] = []): Entree[] {
  const m = new Map<string, Entree>(), neufs = new Set(g.nouveaux), plats = libelles.map(([n, l]): [number, string] => [n, plat(l)]);
  for (const { terme, cle, codes, ssmsi } of termes) m.set(plat(terme), { terme, cle, loi: g.loi[terme], codes, ssmsi, sp: [], neuf: false });
  for (const [titre, id, texte] of g.sp) {
    const k = plat(titre), e = m.get(k) ?? { terme: titre[0].toUpperCase() + titre.slice(1), codes: codesSp[titre] ?? codesDuMot(titre, texte, plats, larges), sp: [], neuf: false };
    if (!e.sp.some((x) => plat(x.texte) === plat(texte))) e.sp.push({ id, texte });
    if (neufs.has(id)) e.neuf = true;
    m.set(k, e);
  }
  for (const [terme, page] of ssmsi) { const e = m.get(plat(terme)); if (e) e.ssmsi ??= page; else m.set(plat(terme), { terme, codes: [], ssmsi: page, sp: [], neuf: false }); }
  return [...m.values()].sort((a, b) => a.terme.localeCompare(b.terme, "fr"));
}
