import type { Infraction } from "./data";

export interface Circonstances { lieu: string; date: string; heure: string; faits: string }

/** Morceaux du chef de prévention. `champ` : partie à renseigner. `vide` : restée entre crochets, y compris dans la copie. */
export function chefDePrevention(d: Infraction, c: Circonstances): { texte: string; champ?: keyof Circonstances; vide?: boolean }[] {
  const champ = (champ: keyof Circonstances, v: string, attendu: string) => (v.trim() ? { champ, texte: v.trim() } : { champ, texte: `[${attendu}]`, vide: true });
  // Date saisie AAAA-MM-JJ : découpée à la main, sans fuseau horaire
  const [a, m, j] = c.date.split("-");
  return [
    { texte: "Pour avoir à " }, champ("lieu", c.lieu, "lieu"),
    { texte: ", le " }, champ("date", c.date && `${j}/${m}/${a}`, "date"),
    ...(c.heure ? [{ texte: ` à ${c.heure.replace(":", " h ")}` }] : []),
    { texte: `, en tout cas sur le territoire national et depuis temps non couvert par la prescription, commis l'infraction suivante : ${d.qualification.replace(/[.\s]+$/, "")}, en l'espèce ` },
    champ("faits", c.faits.trim().replace(/\.+$/, ""), "décrire les faits"),
    { texte: `.\n\nFaits prévus par : ${d.definition || "(non précisé dans la liste officielle)"}\nRéprimés par : ${d.repression || "(non précisé dans la liste officielle)"}\n\nCode NATINF : ${d.natinf}` },
  ];
}
export const texteDuChef = (d: Infraction, c: Circonstances) => chefDePrevention(d, c).map((p) => p.texte).join("");
export const SANS_CIRCONSTANCES: Circonstances = { lieu: "", date: "", heure: "", faits: "" };
