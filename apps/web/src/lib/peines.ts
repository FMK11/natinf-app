import type { Infraction } from "./data";

const NOMBRES: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, douze: 12, quinze: 15, "dix-huit": 18, vingt: 20, trente: 30 };
const duree = (nombre: string, unite: string) => `${NOMBRES[nombre.toLowerCase()] ?? nombre} ${unite}`;

export interface Peine { duree?: string; prison?: string; amende?: string; cle: string; phrase: string }

const PRISON = /((?:[a-zàâéèêîôûç-]+|\d+)(?: et un)?) (ans?|années?|mois) (d'emprisonnement|de réclusion criminelle|de détention criminelle)|(réclusion criminelle à perpétuité)|emprisonnement (?:de |d')((?:[a-zàâéèêîôûç-]+|\d+)(?: et un)?) (ans?|années?|mois)/gi;
const AMENDE = /(\d[\d\s\u00a0\u202f]*)\s*(?:€|euros?) d'amende|amende (?:délictuelle )?de (\d[\d\s\u00a0\u202f]*)\s*(?:€|euros?)/gi;
const MOTS_PRISON = /emprisonnement|réclusion|détention criminelle/gi, MOTS_AMENDE = /(?<!jours?-)amendes?\b/gi;
/** Peine qui dépend d'une circonstance, d'un calcul ou d'un autre texte. */
const VARIABLE = /port[ée]e?s? (?:à|au)|doubl|quintupl|récidive|aggrav|montant|multipli|proportion|par jour|pour cent|%|mêmes peines|autant de fois|unité|par (?:kilo|tonne|animal|mètre)/i;
const PHRASES = /(?<=[.;]) (?=[A-ZÀÉ0-9])/;
/** Régime commun des peines (interdictions, étrangers, récidive) : aucune infraction précise. */
export const REGLES_GENERALES = /^C\.PENAL:13[1-3]-/;
const HORS_CHAMP = /RECIDIVE|PERSONNE MORALE|TENTATIVE|COMPLICITE|BANDE ORGANISEE/;

/**
 * Peine principale relevée mot pour mot dans les articles de répression.
 * Rendue seulement si les articles n'en portent qu'une : au moindre doute, rien.
 */
export function peineRelevee(d: Pick<Infraction, "nature" | "qualification">, articles: { key: string; texte: string }[]): Peine | undefined {
  if ((d.nature !== "delit" && d.nature !== "crime") || HORS_CHAMP.test(d.qualification)) return;
  const trouvees: Peine[] = [];
  for (const { key, texte } of articles) {
    if (REGLES_GENERALES.test(key)) continue;
    // L'amende forfaitaire éteint l'action publique : ce n'est pas la peine encourue
    const t = texte.replace(/[\s\u00a0\u202f]+/g, " ").replace(/’/g, "'").split(PHRASES).filter((s) => !/amende forfaitaire/i.test(s)).join(" ");
    const prisons = [...t.matchAll(PRISON)], amendes = [...t.matchAll(AMENDE)];
    const mots = (re: RegExp) => t.match(re)?.length ?? 0;
    // Aucun chiffre et pas de « puni » : article de procédure ou de peine complémentaire
    if (!prisons.length && !amendes.length && !(/\bpuni/i.test(t) && mots(MOTS_PRISON) + mots(MOTS_AMENDE))) continue;
    if (mots(MOTS_PRISON) !== prisons.length || mots(MOTS_AMENDE) !== amendes.length) return;
    if (prisons.length > 1 || amendes.length > 1 || VARIABLE.test(t)) return;
    const p = prisons[0], a = amendes[0];
    const phrase = t.split(PHRASES).find((s) => (!p || s.includes(p[0])) && (!a || s.includes(a[0])));
    if (!phrase || !/puni|passible/i.test(phrase)) return;
    trouvees.push({
      cle: key, phrase: phrase.trim(),
      duree: p && (p[4] ? "Perpétuité" : p[5] ? duree(p[5], p[6]) : duree(p[1], p[2])),
      prison: p && (p[4] ?? (p[5] ? `${p[5]} ${p[6]} d'emprisonnement` : `${p[1]} ${p[2]} ${p[3]}`)),
      amende: a && `${Number((a[1] ?? a[2]).replace(/\D/g, "")).toLocaleString("fr-FR")} €`,
    });
  }
  // Deux codes peuvent répéter la même peine : elle compte une fois
  if (!trouvees.length || trouvees.some((x) => x.prison !== trouvees[0].prison || x.amende !== trouvees[0].amende)) return;
  // Un crime sans réclusion ou un délit avec réclusion : l'article ne vise pas cette infraction
  const criminelle = /réclusion|détention/i.test(trouvees[0].prison ?? "");
  return criminelle === (d.nature === "crime") ? trouvees[0] : undefined;
}
