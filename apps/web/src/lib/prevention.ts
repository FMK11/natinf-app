import type { Infraction } from "./data";
import type { Modele } from "./natinfo";

export interface Circonstances {
  lieu: string; date: string; heure: string; faits: string;
  /** Rédaction choisie, puis variante de fait et champs propres à cette rédaction */
  modele?: number; variante?: number; champs?: Record<string, string>;
}
/** Un morceau du texte. `champ` : nom du champ de saisie qui le remplit. `vide` : resté entre crochets, y compris dans la copie. */
export interface Morceau { texte: string; champ?: string; vide?: boolean }

const sansPoint = (s: string) => s.trim().replace(/[.\s]+$/, "");
export const nomDuChamp = (cle: string) => { const s = cle.replace(/_/g, " ").trim(); return s.charAt(0).toUpperCase() + s.slice(1); };

export function chefDePrevention(d: Infraction, c: Circonstances, modeles: Modele[] = []): Morceau[] {
  const champ = (nom: string, v: string, attendu: string): Morceau => (v.trim() ? { champ: nom, texte: v.trim() } : { champ: nom, texte: `[${attendu}]`, vide: true });
  // Date saisie AAAA-MM-JJ : découpée à la main, sans fuseau horaire
  const [a, m, j] = c.date.split("-");
  const lieu = champ("lieu", c.lieu, "lieu"), date = champ("date", c.date && `${j}/${m}/${a}`, "date");
  const heure: Morceau[] = c.heure ? [{ texte: ` à ${c.heure.replace(":", " h ")}` }] : [];
  const fin: Morceau = { texte: `.\n\nFaits prévus par : ${d.definition || "(non précisé dans la liste officielle)"}\nRéprimés par : ${d.repression || "(non précisé dans la liste officielle)"}\n\nCode NATINF : ${d.natinf}` };

  const modele = modeles[c.modele ?? 0];
  if (!modele) return [
    { texte: "Pour avoir à " }, lieu, { texte: ", le " }, date, ...heure,
    { texte: `, en tout cas sur le territoire national et depuis temps non couvert par la prescription, commis l'infraction suivante : ${sansPoint(d.qualification)}, en l'espèce ` },
    champ("faits", sansPoint(c.faits), "décrire les faits"), fin,
  ];

  /** Les accolades de la rédaction deviennent des champs ; {fait} reprend la variante choisie, qui peut contenir les siens. */
  const lire = (texte: string): Morceau[] => texte.split(/(\{[^{}]+\})/).filter(Boolean).flatMap((t): Morceau[] => {
    const cle = /^\{(.+)\}$/.exec(t)?.[1];
    if (!cle) return [{ texte: t }];
    if (cle === "lieu") return [lieu];
    if (cle === "date") return [date, ...heure];
    if (cle === "fait" && modele.faits.length) return lire(modele.faits[c.variante ?? 0] ?? modele.faits[0]);
    return [champ(cle, c.champs?.[cle] ?? "", cle.replace(/_/g, " "))];
  });
  return [...lire(sansPoint(modele.corps)), ...(c.faits.trim() ? [{ texte: ", en l'espèce " }, champ("faits", sansPoint(c.faits), "faits")] : []), fin];
}

/** Champs à remplir pour la rédaction affichée, en plus du lieu, de la date et des faits. */
export function champsDuModele(modele: Modele, variante = 0): string[] {
  const texte = modele.corps + (modele.corps.includes("{fait}") ? modele.faits[variante] ?? "" : "");
  return [...new Set([...texte.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1]))].filter((k) => !["lieu", "date", "heure"].includes(k) && !(k === "fait" && modele.faits.length));
}
export const texteDuChef = (d: Infraction, c: Circonstances, modeles?: Modele[]) => chefDePrevention(d, c, modeles).map((p) => p.texte).join("");
export const SANS_CIRCONSTANCES: Circonstances = { lieu: "", date: "", heure: "", faits: "" };
