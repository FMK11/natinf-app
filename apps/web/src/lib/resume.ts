import { ACTION, finPrescription } from "./calculs";
import { amendeContravention } from "./amendes";
import { getTextesAu, getTextes, getTextesParCle, type ArticleAu, type Infraction } from "./data";
import { mesures, type Mesure } from "./mesures";
import { peineRelevee, type Peine } from "./peines";

export type PeineAu = { peine: Peine; source?: { numero: string; codeName: string } } | null;
export const peineDans = (d: Infraction, textes: ArticleAu[]): PeineAu => {
  // Un article de répression absent de la base peut porter une autre peine : ne rien affirmer
  const p = textes.every((a) => a.texte) ? peineRelevee(d, textes.map((a) => ({ key: a.key, texte: a.texte!.texte }))) : undefined;
  return p ? { peine: p, source: textes.find((a) => a.key === p.cle) } : null;
};
export const peineEnMots = (d: Infraction, p: PeineAu | undefined) =>
  d.nature === "contravention" ? (amendeContravention(d).max ? `${amendeContravention(d).max!.toLocaleString("fr-FR")}\u00a0€ d'amende au maximum` : "à lire dans les articles de répression")
    : p ? [p.peine.duree && `${p.peine.duree} ${p.peine.prison!.replace(/^.*?(d'emp|de p|de r|de d)/, "$1").replace(/ à perpétuité/, "")}`, p.peine.amende && `${p.peine.amende} d'amende`].filter(Boolean).join(" et ")
      : "à lire dans les articles de répression";

export const textesMesures = async () => { const [adn, itv, org] = await getTextesParCle(["C.P.P:706-55", "C.ROUTE:R121-6", "C.P.P:706-73"]); return { adn: adn?.texte?.texte, sansInterception: itv?.texte?.texte, organisee: org?.texte?.texte }; };

export interface Resume { i: Infraction; peine: string; mesures: Mesure[]; prescription: string | null }
/** Ce qu'un dossier ou une comparaison montre d'une infraction, à la date des faits si elle est connue. */
export async function resumer(i: Infraction, jour?: string): Promise<Resume> {
  const p = peineDans(i, jour ? await getTextesAu(i.repression, jour) : await getTextes(i.repression));
  const regle = ACTION.find((a) => a.id === i.nature);
  return {
    i, peine: peineEnMots(i, p),
    mesures: i.nature === "autre" ? [] : mesures(i, p?.peine, { ...await textesMesures(), repression: (jour ? await getTextesAu(i.repression, jour) : await getTextes(i.repression)).map((a) => ({ key: a.key, texte: a.texte?.texte ?? "" })) }).filter((m) => m.statut !== "non"),
    prescription: jour && regle ? finPrescription(regle, jour) : null,
  };
}
