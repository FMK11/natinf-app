/** Règles de la garde à vue. Relues le 28 décembre 2026 dans le code de procédure pénale et le code de la justice pénale des mineurs. */
export type RegimeId = "commun" | "organisee" | "stups" | "incorpore" | "organisee2" | "terrorisme" | "mineur" | "mineur16" | "retenue";
export interface Prolongation { id: string; heures: number; le: string; autorite: string }
export interface Action { id: string; quoi: string; debut: string; fin: string; note: string }
export interface Droit { notifie: boolean; demande: "" | "oui" | "non"; heure: string; suite: string }
export interface GardeAVue {
  id: string; rang: number; procedure: string; debut: string; notification: string; /** Minutes déjà passées en garde à vue pour les mêmes faits */ deja: number;
  regime: RegimeId; natinfs: number[]; motifs: number[];
  droits: Record<string, Droit>; langue: string; interprete: string; emargement: "" | "signe" | "refus";
  prolongations: Prolongation[]; actions: Action[]; observations: string;
  /** Premier enregistrement : c'est lui qui lance le décompte. */ lancee: number; fin: string; issue: string; maj: number;
}
export interface Etape { heures: number[]; autorite: string; condition: string; obligations?: string }
export interface Regime { nom: string; court: string; detail: string; base: number; articles: string; etapes: Etape[]; mineur?: boolean; avocat: string }

const PR = "Procureur de la République ou juge d'instruction", JLD = "Juge des libertés et de la détention ou juge d'instruction";
const seconde: Etape = { heures: [24], autorite: PR, condition: "Crime ou délit puni d'au moins 1 an d'emprisonnement", obligations: "Autorisation écrite et motivée, avec présentation possible au magistrat" };
const supplementaires: Etape[] = [
  { heures: [24, 48], autorite: JLD, condition: "Nécessités de l'enquête. Une seule prolongation de 48 heures si la durée prévisible des investigations le justifie", obligations: "Présentation au magistrat, examen médical obligatoire, nouvel entretien avec l'avocat" },
  { heures: [24], autorite: JLD, condition: "Nécessités de l'enquête", obligations: "Nouvel examen médical et nouvel entretien avec l'avocat à proposer" },
];
const AVOCAT = "Auditions sans l'avocat : 12 heures au plus sur décision du procureur, jusqu'à la 24e heure par le JLD si la peine est d'au moins 5 ans (art. 63-4-2)";
const REPORT = (h: number) => `Intervention de l'avocat différable jusqu'à ${h} heures sur décision écrite et motivée : procureur jusqu'à la 24e heure, puis JLD (art. 706-88)`;

export const REGIMES: Record<RegimeId, Regime> = {
  commun: { nom: "Droit commun, majeur", court: "Droit commun", detail: "Crime ou délit puni d'emprisonnement", base: 24, articles: "art. 62-2 à 64 du CPP", etapes: [seconde], avocat: AVOCAT },
  organisee: { nom: "Criminalité organisée (706-73)", court: "Criminalité organisée", detail: "Infractions de l'article 706-73, hors stupéfiants et terrorisme", base: 24, articles: "art. 63, 706-73 et 706-88 du CPP", etapes: [seconde, ...supplementaires], avocat: REPORT(48) },
  stups: { nom: "Trafic de stupéfiants (706-73, 3°)", court: "Stupéfiants", detail: "Crimes et délits de trafic de stupéfiants", base: 24, articles: "art. 63, 706-73 3° et 706-88 du CPP", etapes: [seconde, ...supplementaires], avocat: REPORT(72) },
  incorpore: { nom: "Stupéfiants dans le corps (in corpore)", court: "Stupéfiants in corpore", detail: "Présence établie par un examen médical avant la 96e heure", base: 24, articles: "art. 706-88 et 706-88-2 du CPP", etapes: [seconde, ...supplementaires, { heures: [24], autorite: "Juge des libertés et de la détention", condition: "Présence de stupéfiants dans le corps établie par certificat médical", obligations: "Droit à un entretien avec l'avocat et à un nouvel examen médical" }], avocat: REPORT(72) },
  organisee2: { nom: "Délinquance organisée (706-73-1)", court: "Article 706-73-1", detail: "Escroquerie en bande organisée, travail dissimulé en bande organisée, etc.", base: 24, articles: "art. 63, 706-73-1 et 706-88-3 du CPP", etapes: [seconde, { heures: [24], autorite: JLD, condition: "À titre exceptionnel, nécessités de l'enquête", obligations: "Présentation au magistrat avant la décision et examen médical" }], avocat: AVOCAT },
  terrorisme: { nom: "Terrorisme (706-73, 11°)", court: "Terrorisme", detail: "Crimes et délits constituant des actes de terrorisme", base: 24, articles: "art. 706-73 11°, 706-88 et 706-88-1 du CPP", etapes: [seconde, ...supplementaires, ...[1, 2].map((): Etape => ({ heures: [24], autorite: "Juge des libertés et de la détention", condition: "Risque sérieux d'une action terroriste imminente ou coopération internationale", obligations: "Examen médical obligatoire dès le début et droit à un entretien avec l'avocat" }))], avocat: REPORT(72) },
  mineur: { nom: "Mineur de 13 à 17 ans", court: "Mineur", detail: "Garde à vue de droit commun d'un mineur d'au moins 13 ans", base: 24, articles: "art. L413-6 à L413-11 du CJPM", mineur: true, etapes: [{ heures: [24], autorite: PR, condition: "Moins de 16 ans : crime ou délit puni d'au moins 5 ans. À partir de 16 ans : au moins 1 an", obligations: "Présentation préalable au magistrat obligatoire, visioconférence possible" }], avocat: "Avocat obligatoire dès le début : à défaut de choix, bâtonnier saisi sans délai" },
  mineur16: { nom: "Mineur de plus de 16 ans avec un majeur (706-73)", court: "Mineur, 706-73", detail: "Une ou plusieurs personnes majeures sont soupçonnées d'avoir participé", base: 24, articles: "art. L413-11 du CJPM et 706-88 du CPP", mineur: true, etapes: [{ ...seconde, obligations: "Présentation préalable au magistrat obligatoire, visioconférence possible" }, ...supplementaires], avocat: "Avocat obligatoire dès le début : à défaut de choix, bâtonnier saisi sans délai" },
  retenue: { nom: "Retenue, mineur de 10 à 12 ans", court: "Retenue", detail: "Crime ou délit puni d'au moins 5 ans, avec l'accord préalable du magistrat", base: 12, articles: "art. L413-1 à L413-5 du CJPM", mineur: true, etapes: [{ heures: [12], autorite: PR, condition: "À titre exceptionnel, décision motivée", obligations: "Présentation du mineur au magistrat, sauf impossibilité" }], avocat: "Avocat obligatoire dès le début de la retenue" },
};

/** Motifs de l'article 62-2. */
export const MOTIFS = ["Permettre les investigations avec la personne", "Garantir sa présentation au procureur", "Empêcher la modification des preuves", "Empêcher des pressions sur les témoins ou victimes", "Empêcher la concertation avec des complices", "Faire cesser l'infraction"];

export interface ModeleDroit { id: string; nom: string; aide: string; article: string; /** Heures laissées pour faire suite à la demande */ delai?: number; info?: boolean; pour?: "mineur" | "majeur" | "etranger" | "jeune"; saufRetenue?: boolean }
export const DROITS: ModeleDroit[] = [
  { id: "infraction", nom: "Connaître l'infraction, les motifs et la durée", aide: "Qualification, date et lieu présumés, motifs du placement, prolongations possibles", article: "63-1", info: true },
  { id: "silence", nom: "Faire des déclarations, répondre ou se taire", aide: "Après avoir décliné son identité", article: "63-1", info: true },
  { id: "representants", nom: "Représentants légaux prévenus", aide: "Avis obligatoire aux parents, au tuteur ou au service, sauf report décidé par le magistrat", article: "L413-7 CJPM", pour: "mineur", info: true },
  { id: "separe", nom: "Être séparé des majeurs", aide: "Sauf intérêt contraire du mineur ou impossibilité exceptionnelle", article: "Déclaration des droits", pour: "mineur", info: true },
  { id: "proche", nom: "Faire prévenir un proche", aide: "Personne avec qui elle vit, parent, frère, sœur ou toute personne désignée", article: "63-2", delai: 3, pour: "majeur" },
  { id: "employeur", nom: "Faire prévenir son employeur", aide: "En plus du proche", article: "63-2", delai: 3, pour: "majeur" },
  { id: "consulat", nom: "Faire prévenir son consulat", aide: "Personne de nationalité étrangère", article: "63-2", delai: 3, pour: "etranger" },
  { id: "communiquer", nom: "Communiquer avec un proche", aide: "Par écrit, téléphone ou entretien, 30 minutes au plus, sur autorisation de l'OPJ", article: "63-2 II", saufRetenue: true },
  { id: "medecin", nom: "Être examiné par un médecin", aide: "Une nouvelle fois à chaque prolongation", article: "63-3", delai: 3 },
  { id: "avocat", nom: "Être assisté par un avocat", aide: "Choisi ou commis d'office, entretien de 30 minutes et présence aux auditions", article: "63-3-1", delai: 2 },
  { id: "accompagne", nom: "Être accompagné par un représentant légal ou un adulte approprié", aide: "Lors des auditions, si l'intérêt du mineur le permet", article: "Déclaration des droits", pour: "mineur" },
  { id: "interprete", nom: "Être assisté par un interprète", aide: "Gratuit, pour les auditions et les échanges avec l'avocat", article: "63-1" },
  { id: "pieces", nom: "Consulter certaines pièces", aide: "PV de notification, certificats médicaux, PV de ses auditions", article: "63-4-1" },
  { id: "observations", nom: "Présenter des observations au magistrat", aide: "Pour demander la fin de la mesure, lors d'une éventuelle prolongation", article: "63-1" },
];
export const droitsPour = (r: RegimeId) => DROITS.filter((d) => (d.pour === "mineur" ? REGIMES[r].mineur : d.pour === "majeur" ? !REGIMES[r].mineur : true) && !(d.saufRetenue && r === "retenue"));
export const droitVide = (): Droit => ({ notifie: false, demande: "", heure: "", suite: "" });

export const ACTIONS = ["Audition", "Repos en cellule", "Repas", "Transport", "Hôpital ou médecin", "Avocat", "Anthropométrie et photos", "Confrontation", "Perquisition", "Fouille", "Appel à un proche", "Avis au magistrat"];
export const ISSUES = ["Remise en liberté", "Présentation au magistrat", "Convocation en justice", "Autre suite"];
/** Actions dont le procès-verbal doit donner la durée ou l'heure (art. 64). */
const DUREES = [["Audition", "Auditions"], ["Repos en cellule", "Repos"]] as const;

const H = 3_600_000;
export const BIENTOT = 3 * H;
export const SEUILS = [180, 60, 15, 0]; // minutes avant l'échéance

/** Les étapes déjà utilisées : une prolongation de 48 heures en remplace deux de 24. */
const rang = (g: Pick<GardeAVue, "prolongations">) => g.prolongations.reduce((s, p) => s + (p.heures > 24 ? 2 : 1), 0);
export const duree = (g: Pick<GardeAVue, "regime" | "prolongations">) => REGIMES[g.regime].base + g.prolongations.reduce((s, p) => s + p.heures, 0);
/** Chaque prolongation s'ajoute à la fin déjà prévue : le temps restant est conservé. */
export const echeance = (g: Pick<GardeAVue, "regime" | "prolongations" | "debut" | "deja">) => new Date(g.debut).getTime() + duree(g) * H - (g.deja || 0) * 60_000;
export const etapeSuivante = (g: Pick<GardeAVue, "regime" | "prolongations">): Etape | undefined => REGIMES[g.regime].etapes[rang(g)];
export const maximum = (r: RegimeId) => REGIMES[r].base + REGIMES[r].etapes.reduce((s, e) => s + e.heures[0], 0);
export const active = (g: GardeAVue) => Boolean(g.lancee && g.debut && !g.fin);

export function etatGav(g: GardeAVue, maintenant = Date.now()) {
  const reste = echeance(g) - maintenant;
  return { reste, niveau: reste <= 0 ? ("depasse" as const) : reste <= BIENTOT ? ("bientot" as const) : ("ok" as const), suite: etapeSuivante(g) };
}
export function enHeures(ms: number) {
  const m = Math.floor(Math.abs(ms) / 60_000);
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}
/** Seuil franchi et pas encore signalé pour cette échéance. Une prolongation change l'échéance, donc relance les rappels. */
export function rappelDu(g: GardeAVue, deja: string | undefined, maintenant = Date.now()): { cle: string; seuil: number } | null {
  if (!active(g)) return null;
  const fin = echeance(g), minutes = (fin - maintenant) / 60_000, seuil = [...SEUILS].reverse().find((s) => minutes <= s);
  if (seuil === undefined) return null;
  const [f, s] = (deja ?? "").split(":").map(Number);
  return f === fin && s <= seuil ? null : { cle: `${fin}:${seuil}`, seuil };
}
export function totaux(g: Pick<GardeAVue, "actions">) {
  const l = DUREES.map(([quoi, nom]) => ({ nom, ms: g.actions.filter((a) => a.quoi === quoi && a.debut && a.fin).reduce((s, a) => s + Math.max(0, new Date(a.fin).getTime() - new Date(a.debut).getTime()), 0) })).filter((x) => x.ms);
  return l.map((x) => `${x.nom} : ${enHeures(x.ms)}`);
}
/** Numéro de procédure XXXXX-XXXXX-ANNÉE, mis en forme pendant la frappe. */
export function formaterProcedure(s: string) {
  const x = s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 14);
  return [x.slice(0, 5), x.slice(5, 10), x.slice(10)].filter(Boolean).join("-");
}
export const procedureValide = (s: string) => /^[A-Z0-9]{5}-[A-Z0-9]{5}-(19|20)\d\d$/.test(s);

export const AVERTISSEMENT = [
  "Le présent module constitue une simple aide au suivi de la garde à vue. Il ne se substitue ni aux logiciels de rédaction des procédures de la gendarmerie nationale (LRPGN) et de la police nationale (LRPPN), ni au registre de garde à vue, dont les mentions priment en toutes circonstances sur le déroulement de la mesure.",
  "Il appartient à l'officier de police judiciaire de vérifier les délais, les droits notifiés et les autorisations délivrées par le magistrat compétent.",
  "L'auteur de l'application ne saurait être tenu pour responsable des conséquences d'une erreur, d'une omission ou d'un dysfonctionnement survenu au cours de la mesure.",
];

const ics = (d: number) => new Date(d).toISOString().replace(/[-:]|\.\d{3}/g, "");
/** Alarmes pour l'agenda du téléphone : elles sonnent même si l'app est fermée. Rien sur l'affaire n'y figure. */
export function agenda(g: GardeAVue, maintenant = Date.now()) {
  const fin = echeance(g), alarmes = SEUILS.filter(Boolean).map((m) => ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Échéance de garde à vue", `TRIGGER:-PT${m}M`, "END:VALARM"]).flat();
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NAT-INF//FR", "BEGIN:VEVENT", `UID:gav-${g.id}@nat-inf`, `SEQUENCE:${g.prolongations.length}`, `DTSTAMP:${ics(maintenant)}`, `DTSTART:${ics(fin)}`, `DTEND:${ics(fin + 15 * 60_000)}`, `SUMMARY:Échéance de garde à vue (personne ${g.rang})`, "DESCRIPTION:Renseigner la prolongation ou la fin de la mesure dans NAT-INF.", ...alarmes, "END:VEVENT", "END:VCALENDAR"].join("\r\n") + "\r\n";
}
