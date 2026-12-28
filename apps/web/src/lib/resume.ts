import { ACTION, finPrescription } from "./calculs";
import { AMENDE_MAX, getTextesAu, getTextes, getTextesParCle, type ArticleAu, type Infraction } from "./data";
import { mesures, type Mesure } from "./mesures";
import { peineRelevee, type Peine } from "./peines";

export type PeineAu = { peine: Peine; source?: { numero: string; codeName: string } } | null;
export const peineDans = (d: Infraction, textes: ArticleAu[]): PeineAu => {
  // Un article de répression absent de la base peut porter une autre peine : ne rien affirmer
  const p = textes.every((a) => a.texte) ? peineRelevee(d, textes.map((a) => ({ key: a.key, texte: a.texte!.texte }))) : undefined;
  return p ? { peine: p, source: textes.find((a) => a.key === p.cle) } : null;
};
export const peineEnMots = (d: Infraction, p: PeineAu | undefined) =>
  d.nature === "contravention" && AMENDE_MAX[d.classe] ? `${AMENDE_MAX[d.classe].toLocaleString("fr-FR")}\u00a0€ d'amende au maximum`
    : p ? [p.peine.duree && `${p.peine.duree} ${p.peine.prison!.replace(/^.*?(d'emp|de r|de d)/, "$1").replace(/ à perpétuité/, "")}`, p.peine.amende && `${p.peine.amende} d'amende`].filter(Boolean).join(" et ")
      : "à lire dans les articles de répression";

export const textesMesures = async () => { const [adn, itv] = await getTextesParCle(["C.P.P:706-55", "C.ROUTE:R121-6"]); return { adn: adn?.texte?.texte, sansInterception: itv?.texte?.texte }; };

export interface Resume { i: Infraction; peine: string; mesures: Mesure[]; prescription: string | null }
/** Ce qu'un dossier ou une comparaison montre d'une infraction, à la date des faits si elle est connue. */
export async function resumer(i: Infraction, jour?: string): Promise<Resume> {
  const p = peineDans(i, jour ? await getTextesAu(i.repression, jour) : await getTextes(i.repression));
  const regle = ACTION.find((a) => a.id === i.nature);
  return {
    i, peine: peineEnMots(i, p),
    mesures: i.nature === "autre" ? [] : mesures(i, p?.peine, await textesMesures()).filter((m) => m.statut === "oui" || m.statut === "possible"),
    prescription: jour && regle ? finPrescription(regle, jour) : null,
  };
}
