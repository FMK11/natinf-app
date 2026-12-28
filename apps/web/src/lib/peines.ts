import { parseRefs } from "./articles.ts";
import type { Infraction } from "./data";

const NOMBRES: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, douze: 12, quinze: 15, "dix-huit": 18, vingt: 20, trente: 30 };
const duree = (nombre: string, unite: string) => `${NOMBRES[nombre.toLowerCase()] ?? nombre} ${unite}`;

export interface Peine { duree?: string; prison?: string; amende?: string; cle: string; phrase: string }

const PRISON = /((?:[a-zàâéèêîôûç-]+|\d+)(?: et un)?) (ans?|années?|mois) (d'emprisonnement|de prison|de réclusion criminelle|de détention criminelle)|(réclusion criminelle à perpétuité)|emprisonnement (?:de |d')((?:[a-zàâéèêîôûç-]+|\d+)(?: et un)?) (ans?|années?|mois)/gi;
const AMENDE = /(\d[\d\s\u00a0\u202f]*)\s*(?:€|euros?) d'amende|amende (?:délictuelle )?de (\d[\d\s\u00a0\u202f]*)\s*(?:€|euros?)/gi;
const MOTS_PRISON = /emprisonnement|(?<=(?:an|mois) )de prison|(?<=ans )de prison|réclusion|détention criminelle/gi, MOTS_AMENDE = /(?<!jours?-)amendes?\b/gi;
/** Peine qui dépend d'une circonstance, d'un calcul ou d'un autre texte. */
const VARIABLE = /port[ée]e?s? (?:à|au)|doubl|quintupl|récidive|aggrav|montant|multipli|proportion|par jour|pour cent|%|mêmes peines|autant de fois|unité|sans pouvoir excéder|chaque (?:omission|infraction)|par (?:hectare|omission|infraction|jour|kilo|tonne|animal|mètre)/i;
/** Fin de phrase, sans couper « l'article L. 234-9 » ni « 4, 5 millions ». Une mention du Conseil constitutionnel entre crochets reste à part. */
const PHRASES = /(?<=[.;])(?<!(?:^|[^A-Za-zÀ-ÿ])(?:[A-Z]|LO|art|al|n|MM)\.|: \d{1,2}\.) (?=[A-ZÀÉ0-9[«])/;
/** Régime commun des peines (interdictions, étrangers, récidive) : aucune infraction précise. */
export const REGLES_GENERALES = /^C\.PENAL:13[1-3]-/;
const HORS_CHAMP = /RECIDIVE|PERSONNE MORALE|TENTATIVE|COMPLICITE|BANDE ORGANISEE/;

/**
 * Peine principale relevée mot pour mot dans les articles de répression.
 * Rendue seulement si les articles n'en portent qu'une : au moindre doute, rien.
 */
export function peineRelevee(d: Pick<Infraction, "nature" | "qualification"> & { repression?: string; definition?: string }, articles: { key: string; texte: string }[]): Peine | undefined {
  if ((d.nature !== "delit" && d.nature !== "crime") || HORS_CHAMP.test(d.qualification)) return;
  const trouvees: Peine[] = [];
  // Seul article à deux peines dont l'une est écrite sans le mot amende : l'ivresse et les violences de son auteur
  const stade = articles.find((a) => a.key === "C.SPORT:L332-4" && a.texte.includes("est puni de 7 500 euros."));
  if (stade && !/VIOLENCE/.test(d.qualification)) return { cle: stade.key, amende: `${(7500).toLocaleString("fr-FR")} €`, phrase: phrases(stade.texte)[0] };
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
    const cite = alineaDe(d, key, texte, phrase);
    if (cite === false) continue;
    trouvees.push({
      cle: key, phrase: cite ? `${phrase.trim()} […] ${cite}` : phrase.trim(),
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

/**
 * L'alinéa que la fiche désigne porte-t-il la peine lue ? Vide : oui, ou la fiche n'en désigne aucun.
 * Texte : il la reprend par « la même peine », à citer aussi. `false` : il renvoie à la peine d'un autre article.
 */
function alineaDe(d: { repression?: string; definition?: string }, key: string, texte: string, phrase: string): string | false {
  const bloc = [d.repression, d.definition].map((t) => {
    const numero = parseRefs(t ?? "").find((a) => a.key === key)?.numero;
    return numero && t!.split(/(?=ART\.)/).find((b) => parseRefs(b.replace(/[\s,]+$/, ""))[0]?.numero === numero);
  }).find((b) => b && /§|AL\./.test(b));
  if (!bloc) return "";
  const tout = lisse(texte), cites = alineasCites(tout, bloc.replace(/^ART\.[^§A]*(?=§|AL\.|$)/, "")).filter(Boolean);
  if (!cites.length || cites.some((l) => l.includes(phrase.trim().slice(0, 60)))) return "";
  const ici = (l: string) => MEMES.test(l) || /peines? (?:prévues?|mentionnées?) (?:par|au|à) (?:le |l'alinéa |cet )?(?:premier|deuxième|troisième|précédent|article)/i.test(l);
  const meme = cites.flatMap(phrases).find(ici);
  if (meme) return meme.trim();
  return cites.some((l) => RENVOI.test(l)) ? false : "";
}

/** Phrase qui n'annonce pas la peine principale d'une personne physique. */
const ANNEXES = /personnes? morales? (?:déclarées?|reconnues?|coupables?|encour|responsables?)|(?:applicables?|encourues?) (?:aux|par les) personnes morales|amendes? (?:forfaitaires?|civiles?|administratives?|prononcées?)|contravention|complémentaires?|contrainte judiciaire/i;
const VIOLATION = /méconnaître cette interdiction|violation[^.]{0,40} des interdictions prévues/i;
const DIRECTE = /\b(?:est|sont|sera|seront) (?:également )?punie?s? (?:de |d')[^,;]{0,40}(?:emprisonnement|amende(?! (?:civile|administrative|forfaitaire)))/i;
const ANNEXE = { test: (s: string) => VIOLATION.test(s) || (ANNEXES.test(s) && !DIRECTE.test(s)) };
const RENVOI = /puni\w* (?:comme|des (?:mêmes )?peines? (?:prévues?|mentionnées?|portées?|édictées?))|peines? (?:prévues?|mentionnées?) (?:à l'|aux |par l')article/i;
const MEMES = /(?:mêmes? peines?|peines? (?:prévues?|mentionnées?) (?:au|à l'alinéa|aux? (?:premier|deuxième|précédent)))/i;
/** `recidive` : amende seule, mais emprisonnement encouru en cas de récidive. */
export type Emprisonnement = { prison: boolean; prolongeable?: boolean; recidive?: boolean };
type Article = { key: string; texte: string };
const lisse = (t: string) => t.replace(/[ \u00a0\u202f]+/g, " ").replace(/’/g, "'");
const phrases = (t: string) => lisse(t).split("\n").flatMap((l) => l.split(PHRASES));
const aPrison = (s: string) => /emprisonnement|(?:ans?|mois) de prison|réclusion|détention criminelle/i.test(s);
const aAmende = (s: string) => /amende/i.test(s) && /\d ?(?:€|euros?|francs?|F\b)|d'une amende|amende égale|amende (?:pouvant|dont|prévue|comprise)/i.test(s);
const DUREES = /(?:([a-zàâéèêîôûç-]+|\d+)(?: et un)? (ans?|années?|mois) (?:au plus )?(?:d'emprisonnement|de prison|de réclusion|de détention criminelle)|(?:emprisonnement|réclusion criminelle|détention criminelle)[^.;]{0,80}?(?<![a-zà-ÿ])(?:de|d'|à) ?([a-zàâéèêîôûç-]+|\d+) (ans?|années?|mois))/gi;
/** `prolongeable` : aucune des peines lues n'est inférieure à un an. */
const enPeine = (peines: string[]): Emprisonnement => {
  const durees = peines.map((s) => [...s.matchAll(DUREES)].map((m) => { const n = (m[1] ?? m[3]).toLowerCase(), v = NOMBRES[n] ?? Number(n); return /mois/i.test(m[2] ?? m[4]) ? v : v * 12; }));
  const lues = durees.every((d) => d.length > 0 && d.every(Number.isFinite)) || peines.every((s) => /perpétuité/i.test(s));
  return { prison: true, prolongeable: lues ? durees.flat().every((m) => m >= 12) : undefined };
};

/** Un délit est-il puni d'emprisonnement ? Vrai pour tous les alinéas des articles de répression, donc sans avoir à choisir. */
function unanime(utiles: Article[]): Emprisonnement | undefined {
  if (!utiles.length || utiles.some((a) => !a.texte)) return;
  const toutes = utiles.flatMap((a) => phrases(a.texte)), peines = toutes.filter((s) => (aPrison(s) || aAmende(s)) && !ANNEXE.test(s));
  if (!peines.length) return;
  if (!toutes.some(aPrison)) return toutes.some((s) => RENVOI.test(s) && !ANNEXE.test(s)) ? undefined : { prison: false };
  if (peines.every(aPrison)) return enPeine(peines);
}

/** Alinéas cités, « §II AL.2 » : la liste NATINF compte chaque ligne de l'article, ou du paragraphe s'il est donné. */
export function alineasCites(texte: string, renvoi: string): string[] {
  let lignes = texte.split("\n").map((l) => l.trim()).filter(Boolean);
  const par = /§ ?([IVX]+(?:[ -](?:BIS|TER|QUATER))?|\d+(?!.*§))/.exec(renvoi)?.[1];
  if (par) {
    const debut = lignes.findIndex((l) => new RegExp(`^${par.replace(/[ -]/, "[ -]")} ?(?:\\.|°|[-–—])`, "i").test(l));
    if (debut < 0) return [];
    const suivant = /\d/.test(par) ? /^\d+ ?\./ : /^[IVX]+(?:[ -](?:bis|ter|quater))? ?(?:\.|[-–—])/i;
    const fin = lignes.findIndex((l, i) => i > debut && suivant.test(l));
    lignes = lignes.slice(debut, fin < 0 ? undefined : fin);
  }
  const al = [...renvoi.matchAll(/AL\. ?(\d+)/g)].map((m) => Number(m[1]));
  if (al.length) return al.map((n) => lignes[n - 1] ?? "");
  const points = [...renvoi.matchAll(/(\d+)°/g)].flatMap((m) => lignes.filter((l) => l.startsWith(`${m[1]}°`)));
  return points.length ? points : lignes;
}

/** Même question, lue dans l'alinéa que la liste NATINF désigne, article après article. */
function parAlinea(repression: string, articles: Article[], recidive: boolean): Emprisonnement | undefined {
  const parNumero = new Map(parseRefs(repression).map((a) => [a.numero, a.key]));
  for (const bloc of repression.split(/(?=ART\.)/)) {
    const numero = parseRefs(bloc.replace(/[\s,]+$/, ""))[0]?.numero, key = numero && parNumero.get(numero);
    if (!key || REGLES_GENERALES.test(key)) continue;
    const texte = articles.find((a) => a.key === key)?.texte;
    if (!texte) return;
    const tout = lisse(texte), cites = alineasCites(tout, bloc.replace(/^ART\.[^§A]*(?=§|AL\.|$)/, ""));
    let peines = cites.flatMap((l) => phrases(l)).filter((s) => (aPrison(s) || aAmende(s)) && !ANNEXE.test(s));
    if (peines.some((s) => !/récidive/i.test(s))) peines = peines.filter((s) => /récidive/i.test(s) === recidive || (recidive && !peines.some((x) => /récidive/i.test(x))));
    // « Est puni des mêmes peines » : celles de l'alinéa précédent qui en fixe une.
    if (!peines.length && cites.some((l) => MEMES.test(l) && !ANNEXE.test(l))) {
      const avant = tout.slice(0, Math.max(0, tout.indexOf(cites.find((l) => MEMES.test(l))!)));
      peines = phrases(avant).filter((s) => (aPrison(s) || aAmende(s)) && !ANNEXE.test(s)).slice(-1);
    }
    // L'infraction est elle-même la violation d'une interdiction.
    if (!peines.length) peines = cites.flatMap((l) => phrases(l)).filter((s) => VIOLATION.test(s) && DIRECTE.test(s));
    if (!peines.length) continue;
    if (peines.every(aPrison)) return enPeine(peines);
    if (aPrison(peines[0])) return enPeine([peines[0]]);
    return { prison: false, ...(phrases(tout).some((s) => /récidive/i.test(s) && aPrison(s) && !ANNEXE.test(s)) ? { recidive: true } : {}) };
  }
  // Amendes administratives, renvois sans peine : aucun des articles cités ne parle d'emprisonnement.
  if (!articles.some((a) => aPrison(a.texte) || RENVOI.test(lisse(a.texte)))) return { prison: false };
}

/**
 * Articles lus un par un, dont la peine est écrite hors des tournures habituelles.
 * `recidive` : six mois d'emprisonnement dans les trois articles concernés.
 * Chaque ligne ne vaut que tant que l'article contient la phrase lue : article, renvoi de la fiche, phrase, résultat.
 */
const LUES: [cle: string, renvoi: RegExp, phrase: RegExp, lu: Emprisonnement][] = [
  ["LOI DU 29/07/1881:13", /ART\.13 AL\.9/, /passible de trois mois d'emprisonnement/, { prison: true, prolongeable: false }],
  ["LOI DU 29/07/1881:40", /ART\.40/, /sous peine de six mois d'emprisonnement/, { prison: true, prolongeable: false }],
  ["LOI 86-1067 DU 30/09/1986:78", /ART\.78 §I,/, /^I\. ?-Sera puni de 75 000 euros d'amende/, { prison: false, recidive: true }],
  ["C.G.I:1746", /ART\.1746 §I /, /En cas de récidive de cette infraction, le tribunal peut, outre cette amende, prononcer une peine de six mois d'emprisonnement/, { prison: false, recidive: true }],
  ["C.TRAVAIL:L4746-1", /L\.4746-1 [12]°/, /est puni d'une amende de 50 000 €/, { prison: false }],
  ["C.ENVIR:L218-19", /L\.218-19 §I AL\.[67]/, /3° 4, 5 millions d'euros d'amende/, { prison: false }],
  ["LOI 2023-451 DU 09/06/2023:4", /ART\.4 §IX/, /punie de la peine prévue à l'article L\. 132-2 du code de la consommation/, { prison: true, prolongeable: true }],
  ["C.SANTE.PUB:L5442-12", /L\.5442-12 §I,/, /^I\.-Est puni de 37 500 € d'amende/, { prison: false, recidive: true }],
  ["C.SPORT:L332-4", /^(?!.*VIOLENCE).*ART\.L\.332-4,/, /est puni de 7 500 euros\./, { prison: false }],
  // Prison dans un alinéa cité, à côté d'un autre qui ne règle que l'amende
  ["C.PENAL:224-4", /ART\.224-5-2 AL\.1, ART\.224-4 AL\.3/, /la peine est de dix ans d'emprisonnement/, { prison: true, prolongeable: true }],
  ["C.PENAL:224-3", /ART\.224-5-2 AL\.1, ART\.224-3 AL\.3/, /la peine est de dix ans d'emprisonnement/, { prison: true, prolongeable: true }],
  ["C.RURAL:L228-3", /L\.228-3 AL\.3, AL\.[12]/, /S'il s'agit de la fièvre aphteuse, la peine d'amende/, { prison: true, prolongeable: true }],
  ["C.TRANSPORTS:L5242-1", /L\.5242-1 §I AL\.7, AL\.1/, /^I\. ― Est puni de deux ans d'emprisonnement/, { prison: true, prolongeable: true }],
  ["C.J.M:L323-15", /L\.323-15 AL\.4,AL\.[23]/, /doublée dans les cas prévus aux deuxième et troisième alinéas/, { prison: true, prolongeable: true }],
  ["C.J.M:L324-6", /L\.324-6 AL\.2/, /la peine est de cinq ans d'emprisonnement/, { prison: true, prolongeable: true }],
  ["C.J.M:L322-5", /L\.322-5 1°/, /est puni de dix ans d'emprisonnement/, { prison: true, prolongeable: true }],
  ["LOI 2021-1040 DU 05/08/2021:16", /^REITERATION A PLUS DE TROIS REPRISES.*ART\.16 §II /, /les faits sont punis d'un an d'emprisonnement/, { prison: true, prolongeable: true }],
  ["LOI DU 29/07/1881:3", /^RECIDIVE.*ART\.3 AL\.3/, /Une peine de six mois d'emprisonnement pourra être prononcée/, { prison: true, prolongeable: false }],
  ["C.PROPR.INT:L615-13", /PREJUDICE A LA DEFENSE NATIONALE.*L\.615-13/, /une peine d'emprisonnement de un à cinq ans pourra/, { prison: true, prolongeable: true }],
  ["C.PROPR.INT:L623-35", /PREJUDICE A LA DEFENSE NATIONALE.*L\.623-35/, /une peine d'emprisonnement de cinq ans pourra/, { prison: true, prolongeable: true }],
  ["C.PROPR.INT:L623-32", /(?:BANDE ORGANISEE|EN LIGNE).*L\.623-32,/, /un emprisonnement de six mois peut, en outre, être prononcé/, { prison: true, prolongeable: false }],
  ["C.PROPR.INT:L623-32", /L\.623-32,/, /un emprisonnement de six mois peut, en outre, être prononcé/, { prison: false, recidive: true }],
];

/** Emprisonnement encouru pour un délit, et prolongation possible d'une garde à vue (peine d'un an au moins). */
export function emprisonnement(d: { qualification: string; repression: string }, articles: Article[]): Emprisonnement | undefined {
  const cites = new Set(parseRefs(d.repression).map((a) => a.key)), utiles = articles.filter((a) => cites.has(a.key) && !REGLES_GENERALES.test(a.key));
  const lue = LUES.find(([cle, renvoi, phrase]) => renvoi.test(`${d.qualification} ${d.repression}`) && utiles.some((a) => a.key === cle && phrase.test(lisse(a.texte))));
  if (lue) return lue[3].recidive && /RECIDIVE/.test(d.qualification) ? { prison: true, prolongeable: false } : lue[3];
  const u = unanime(utiles);
  return u && (!u.prison || u.prolongeable) ? u : parAlinea(d.repression, utiles, /RECIDIVE/.test(d.qualification)) ?? u;
}
