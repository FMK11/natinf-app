/** Mémentos classés par rubriques, avec leurs règles. Codes et citations contrôlés contre les articles par tests/mementos.test.ts. */
export interface Groupe { titre: string; natinfs: number[] }
export interface Regle { valeur: string; titre: string; citation: string; article: string; note?: string; /** Règle applicable à partir de ce jour, ou jusqu'à la veille de celui-ci. */ des?: string; avant?: string }

export const GROUPES: Record<string, Groupe[]> = {
  "six-points": [
    { titre: "9 points : stupéfiants et alcool ensemble", natinfs: [23762, 29259] },
    { titre: "Alcool ou stupéfiants au volant", natinfs: [13322, 25434, 31060, 33329, 31062, 1247, 8544, 41, 9009, 23761, 29256, 40246, 40247, 40248, 40249] },
    { titre: "Refus et fuite", natinfs: [50, 34490, 25124, 34489, 42, 51, 9164, 22988, 29260, 179] },
    { titre: "Vitesse, piétons et tunnel", natinfs: [21526, 22037, 202, 28031, 26959, 26960, 34691] },
    { titre: "Détecteurs et avertisseurs de contrôle", natinfs: [7557, 22909, 26263, 28650, 28651] },
    { titre: "Permis suspendu, retenu ou obtenu par fraude", natinfs: [5707, 6246, 20504, 6247, 2273, 11051] },
    { titre: "Plaques", natinfs: [48, 45, 49, 25123] },
    { titre: "Obstacle et entrave", natinfs: [6245, 25818, 2271, 11050] },
    { titre: "Éthylotest antidémarrage", natinfs: [29131, 29132, 29633, 29133, 32935, 32936, 32937, 32938, 32939] },
    { titre: "Transport routier automatisé", natinfs: [34800, 34802, 34803, 34805, 34806, 34808, 34809] },
  ],
  "six-points-accidents": [
    { titre: "Homicide", natinfs: [224, 64, 259, 6222, 23760, 23991, 24003, 12314, 24006, 24009, 24012, 24015, 24018, 35, 35939, 35940, 35943, 35945, 24021] },
    { titre: "Blessures, incapacité de plus de 3 mois", natinfs: [258, 26, 1241, 23759, 23990, 24002, 12315, 24005, 24008, 24011, 24014, 24017, 34, 35938, 35941, 35944, 35946, 24020] },
    { titre: "Blessures, incapacité de 3 mois au plus", natinfs: [257, 25, 6221, 23758, 23989, 24001, 12323, 24004, 24007, 24010, 24013, 24016, 24000, 35937, 35942, 35947, 24019] },
  ],
  "gaz-hilarant": [
    { titre: "Usage, détention et transport", natinfs: [40239, 40240, 40241, 40237, 40238] },
    { titre: "Vente et offre", natinfs: [34027, 34028, 34029, 34030, 34031] },
    { titre: "Provocation à l'inhalation", natinfs: [40242, 40243, 40244] },
    { titre: "Autre produit courant détourné", natinfs: [34026] },
    { titre: "Établissement fermé par arrêté", natinfs: [40245] },
  ],
  "inter-files": [
    { titre: "Circulation inter-files", natinfs: [35714, 35715, 35716] },
    { titre: "Infractions voisines", natinfs: [6094, 217, 11054, 6102, 6292] },
  ],
  "conduite-acrobatique": [
    { titre: "Manœuvre acrobatique", natinfs: [35564] },
    { titre: "Rodéo motorisé", natinfs: [32805, 32806] },
    { titre: "Rodéo aggravé : alcool, stupéfiants ou permis", natinfs: [32807, 32808, 32809, 32810, 32811, 32812, 32813, 32814, 32815, 32816] },
    { titre: "Incitation, organisation et promotion", natinfs: [32817, 32818, 32819] },
    { titre: "Rodéo avec victime", natinfs: [35945, 35946, 35947] },
  ],
  "deux-roues": [
    { titre: "Contrôle technique", natinfs: [35613, 35614, 35615] },
    { titre: "Casque et gants", natinfs: [12931, 12932, 22921, 12933, 22922, 32129, 32034, 32033, 32035, 32032] },
    { titre: "Permis, brevet et formation", natinfs: [7536, 22872, 11385, 25341, 21213, 11384, 21214, 28094, 28095, 28096, 28097] },
    { titre: "Débridage, bruit et échappement", natinfs: [28028, 28029, 6126, 22656, 22657, 22658, 35150, 6210] },
    { titre: "Passagers", natinfs: [9921, 22926, 22927] },
    { titre: "Feux", natinfs: [238, 26165, 22887] },
    { titre: "Plaque d'immatriculation", natinfs: [7542, 24028, 24029, 24030] },
    { titre: "Engin non soumis à réception, plus de 25 km/h", natinfs: [27453, 27463, 27450, 27451] },
    { titre: "Circulation et trottoir", natinfs: [10205, 21215, 31085, 31086, 31087] },
  ],
};

const SIX: Regle = { valeur: "6 points", titre: "Pour un délit qui retire des points", article: "C.ROUTE:L223-2",
  citation: "Pour les délits, le retrait de points est égal à la moitié du nombre maximal de points." };
const CUMUL: Regle = { valeur: "8 points", titre: "Au plus, si plusieurs infractions sont commises en même temps", article: "C.ROUTE:L223-2",
  citation: "Dans le cas où plusieurs infractions entraînant retrait de points sont commises simultanément, les retraits de points se cumulent dans la limite des deux tiers du nombre maximal de points." };

export const REGLES: Record<string, Regle[]> = {
  "six-points": [
    { valeur: "9 points", titre: "Un seul cas : usage de stupéfiants et état alcoolique au volant", article: "C.ROUTE:L235-1",
      citation: "Par dérogation à l'article L. 223-2, le délit prévu à la seconde phrase du I du présent article donne lieu de plein droit à la réduction des trois quarts du nombre maximal de points du permis de conduire.",
      note: "Il faut les deux : une analyse sanguine ou salivaire positive et un taux d'alcool qui atteint le seuil légal. L'état manifeste sans analyse (art. L. 237-1) reste à 6 points." },
    SIX,
    { valeur: "6 points", titre: "Au plus, pour une contravention", article: "C.ROUTE:L223-2",
      citation: "Pour les contraventions, le retrait de points est, au plus, égal à la moitié du nombre maximal de points." },
    CUMUL,
  ],
  "six-points-accidents": [
    { valeur: "6 points", titre: "Homicide et blessures à l'occasion de la conduite", article: "C.ROUTE:L232-3",
      citation: "Les infractions d'atteintes involontaires à la vie ou à l'intégrité de la personne, d'homicide routier et de blessures routières commises à l'occasion de la conduite d'un véhicule à moteur prévues par les articles 221-6-1, 221-18 à 221-20 du code pénal donnent lieu de plein droit au retrait de la moitié du nombre maximal de points du permis de conduire." },
    CUMUL,
  ],
  "gaz-hilarant": [
    { valeur: "1 an", titre: "Inhaler hors acte médical", article: "C.SANTE.PUB:L3611-4",
      citation: "L'inhalation de protoxyde d'azote en dehors de tout acte médical est punie d'un an d'emprisonnement et de 3 750 € d'amende.",
      note: "Amende forfaitaire possible : 500 €, minorée 400 €, majorée 1 000 €. Pas pour une personne dépositaire de l'autorité publique ou chargée d'une mission de service public : la peine passe à 5 ans et 75 000 €." },
    { valeur: "2 ans", titre: "Vendre malgré l'interdiction, détenir ou transporter trop", article: "C.SANTE.PUB:L3611-3",
      citation: "La violation des interdictions prévues au présent article est punie de deux ans d'emprisonnement et de 7 500 € d'amende.",
      note: "Amende forfaitaire possible : 500 €, minorée 400 €, majorée 1 000 €. Au 1er février 2027, détenir, transporter, céder ou offrir devient interdit à tous, sauf professionnels autorisés, et l'amende passe à 15 000 €.", avant: "2027-02-01" },
    { valeur: "8,6 g", titre: "Au plus par cartouche pour un particulier, en boîte de 10 au plus", article: "ARRETE-N2O:3", avant: "2027-02-01",
      citation: "aux cartouches dont le poids individuel est égal ou inférieur à 8,6 grammes ; - au sein d'un conditionnement (boite) ne dépassant pas un total de 10 cartouches." },
    { valeur: "2 ans", titre: "Détenir, transporter, céder ou offrir, sauf professionnel autorisé", article: "C.SANTE.PUB:L3611-3", des: "2027-02-01",
      citation: "La violation des interdictions et des réglementations prévues au présent article est punie de deux ans d'emprisonnement et de 15 000 € d'amende.",
      note: "3 ans et 30 000 € si le produit est cédé ou offert à un mineur, dans une école ou à ses abords, ou en ligne. Amende forfaitaire possible hors de ces cas et hors bande organisée : 800 €, minorée 640 €, majorée 1 600 €." },
    { valeur: "2 ans", titre: "Provoquer à l'inhalation ou la présenter sous un jour favorable", article: "C.SANTE.PUB:L3611-5",
      citation: "la provocation au délit prévu à l'article L. 3611-4, même si cette provocation n'a pas été suivie d'effet, ou le fait de présenter ce délit sous un jour favorable est puni de deux ans d'emprisonnement et de 15 000 € d'amende.",
      note: "3 ans et 30 000 € si la provocation est directe et vise un mineur, ou a lieu dans une école ou à ses abords. La liste NATINF cite cet article sous le numéro L. 3611-4-1." },
    { valeur: "15 000 €", titre: "Pousser un mineur à détourner un produit courant", article: "C.SANTE.PUB:L3611-1",
      citation: "Le fait de provoquer un mineur à faire un usage détourné d'un produit de consommation courante pour en obtenir des effets psychoactifs est puni de 15 000 € d'amende." },
    { valeur: "3 ans", titre: "Conduire après une consommation manifeste", article: "C.ROUTE:L237-1",
      citation: "En ayant manifestement consommé volontairement, de façon détournée ou excessive, une ou plusieurs substances psychoactives figurant sur une liste établie dans des conditions déterminées par décret en Conseil d'Etat.",
      note: "3 ans et 9 000 €, avec retrait de 6 points. Aucun décret ne fixe encore cette liste dans la base officielle, et la liste NATINF n'a pas de code pour ce cas." },
    { valeur: "1 mois", titre: "Fermeture administrative du commerce, au plus", article: "C.S.I:L333-4",
      citation: "la fermeture partielle ou totale d'un établissement commercialisant ce produit ou des produits destinés à en faciliter l'extraction afin d'en obtenir des effets psychoactifs en violation des interdictions prévues à l'article L. 3611-3 du code de la santé publique peut être ordonnée par le représentant de l'Etat dans le département ou, à Paris, par le préfet de police, pour une durée n'excédant pas un mois." },
  ],
  "inter-files": [
    { valeur: "50 km/h", titre: "Vitesse maximale entre les files", article: "C.ROUTE:R412-11-3",
      citation: "La vitesse des véhicules en inter-files ne peut excéder 50 km/h" },
    { valeur: "30 km/h", titre: "Si une file est à l'arrêt", article: "C.ROUTE:R412-11-3",
      citation: "Si l'une des files est à l'arrêt, la vitesse des véhicules en inter-files ne peut excéder 30 km/h" },
    { valeur: "70 km/h", titre: "Routes concernées, en circulation dense", article: "C.ROUTE:R412-11-3",
      citation: "Sur les autoroutes et les routes à deux chaussées séparées par un terre-plein central et dotées d'au moins deux voies chacune, où la vitesse maximale autorisée est supérieure ou égale à 70 km/h" },
    { valeur: "1 mètre", titre: "Largeur maximale, deux-roues et trois-roues seulement", article: "C.ROUTE:R412-11-3",
      citation: "tout conducteur d'un véhicule d'une largeur d'un mètre maximum relevant de la catégorie L3e ou L5e définie à l'article R. 311-1 peut circuler entre les files de véhicules situées sur les deux voies, ayant le même sens de circulation, les plus à gauche d'une chaussée",
      note: "Un cyclomoteur (L1e) ou un quad n'y a pas droit." },
    { valeur: "Interdit", titre: "Dépasser un autre véhicule en inter-files", article: "C.ROUTE:R412-11-3",
      citation: "Il est interdit à un véhicule en inter-files de dépasser un autre véhicule en inter-files" },
    { valeur: "Interdit", titre: "Travaux, neige ou verglas", article: "C.ROUTE:R412-11-3",
      citation: "Aucune des voies de circulation sur la chaussée n'est en travaux ou couverte de neige ou de verglas sur tout ou partie de sa surface" },
    { valeur: "3 points", titre: "Retrait pour le conducteur", article: "C.ROUTE:R412-11-3",
      citation: "Cette contravention donne lieu de plein droit à la réduction de trois points du permis de conduire." },
  ],
  "conduite-acrobatique": [
    { valeur: "2 points", titre: "Une manœuvre acrobatique imprudente : contravention de 3e classe", article: "C.ROUTE:R412-6-4",
      citation: "Le fait pour tout conducteur d'un véhicule terrestre à moteur d'adopter une position ou d'effectuer une manœuvre acrobatique ou non conforme aux conditions normales d'utilisation d'un véhicule, caractérisée par son imprudence, sur une voie ouverte à la circulation publique, est puni de l'amende prévue pour les contraventions de la troisième classe." },
    { valeur: "2 ans", titre: "Des manœuvres répétées exprès : délit de rodéo", article: "C.ROUTE:L236-1",
      citation: "Le fait d'adopter, au moyen d'un véhicule terrestre à moteur, une conduite répétant de façon intentionnelle des manœuvres constituant des violations d'obligations particulières de sécurité ou de prudence prévues par les dispositions législatives et réglementaires du présent code est puni de deux ans d'emprisonnement et de 30 000 € d'amende.",
      note: "Amende forfaitaire possible pour ce délit simple : 800 €, minorée 640 €, majorée 1 600 €. L'article n'en dit rien pour les cas aggravés." },
    { valeur: "3 ans", titre: "En réunion", article: "C.ROUTE:L236-1",
      citation: "Les peines sont portées à trois ans d'emprisonnement et à 45 000 € d'amende lorsque les faits sont commis en réunion.",
      note: "Même peine avec alcool, stupéfiants, refus de vérification ou défaut de permis (III)." },
    { valeur: "5 ans", titre: "Si deux de ces circonstances se cumulent", article: "C.ROUTE:L236-1",
      citation: "Les peines sont portées à cinq ans d'emprisonnement et 75 000 € d'amende en cas de cumul d'au moins deux des circonstances prévues aux 1°, 2° et 3° du III." },
    { valeur: "Véhicule", titre: "Confiscation obligatoire", article: "C.ROUTE:L236-3",
      citation: "La confiscation obligatoire du véhicule ayant servi à commettre l'infraction si la personne en est le propriétaire ou, sous réserve des droits du propriétaire de bonne foi, si elle en a la libre disposition" },
  ],
  "deux-roues": [
    { valeur: "5 ans", titre: "Premier contrôle technique", article: "C.ROUTE:R323-27",
      citation: "D'un contrôle technique dans les six mois précédant l'expiration d'un délai de cinq ans à compter de la date de leur première mise en circulation" },
    { valeur: "3 ans", titre: "Contrôles suivants", article: "C.ROUTE:R323-27",
      citation: "Postérieurement à ce contrôle, d'un contrôle technique périodique, renouvelé tous les trois ans" },
    { valeur: "3 points", titre: "Conducteur sans casque, ou casque non attaché", article: "C.ROUTE:R431-1",
      citation: "Lorsque cette contravention est commise par le conducteur, elle donne lieu de plein droit à la réduction de trois points du permis de conduire." },
    { valeur: "1 point", titre: "Conducteur sans gants conformes", article: "C.ROUTE:R431-1-2",
      citation: "Lorsque cette contravention est commise par un conducteur tenu de détenir un permis de conduire à points pour conduire ce véhicule, elle donne lieu de plein droit à la réduction d'un point du permis de conduire." },
  ],
};

/** Quand le retrait devient réel, et combien de points porte le permis. */
const SOURCES_POINTS = ["C.ROUTE:L223-1", "C.ROUTE:L223-2", "C.ROUTE:R223-1", "C.ROUTE:L232-3", "C.ROUTE:L235-1", "C.ROUTE:L237-1"];

/** Articles ouverts sous chaque mémento : ceux des règles, et ceux qui les complètent. */
const EN_PLUS: Record<string, string[]> = { "six-points": SOURCES_POINTS, "six-points-accidents": SOURCES_POINTS, "conduite-acrobatique": ["C.ROUTE:L236-2"], "deux-roues": ["C.ROUTE:R323-1", "C.ROUTE:R325-8"], "gaz-hilarant": ["C.SANTE.PUB:L3611-2", "C.S.I:L334-2"] };
export const sources = (id: string): string[] => [...new Set([...(EN_PLUS[id] ?? []), ...(REGLES[id] ?? []).map((r) => r.article)])];

/** Pour continuer : l'autre partie du même sujet, ou l'outil qui calcule. */
export const SUITES: Record<string, { to: string; titre: string }[]> = {
  "six-points": [{ to: "/mementos/six-points-accidents", titre: "Accidents corporels : 6 points" }],
  "six-points-accidents": [{ to: "/mementos/six-points", titre: "Retrait de 6 points" }],
  "inter-files": [{ to: "/mementos/deux-roues", titre: "Contrôle des deux-roues" }],
  "conduite-acrobatique": [{ to: "/mementos/deux-roues", titre: "Contrôle des deux-roues" }],
  "deux-roues": [{ to: "/outils/controleTechnique", titre: "Calculer la date du contrôle technique" }, { to: "/outils/categories", titre: "Reconnaître la catégorie" }],
};

/** Règles applicables ce jour-là (AAAA-MM-JJ). */
export const reglesAu = (id: string, jour: string): Regle[] | undefined => REGLES[id]?.filter((r) => (!r.des || jour >= r.des) && (!r.avant || jour < r.avant));

export const croissant = (natinfs: number[]) => [...natinfs].sort((a, b) => a - b);

/** Où ranger seul un code publié après la dernière relecture, à partir du jour où la règle s'applique. */
interface Classement { des: string; vise: RegExp; groupes?: [RegExp, string][] }
const CLASSEMENTS: Record<string, Classement> = {
  // Loi en vigueur au 1er février 2027 : interdiction générale du protoxyde d'azote
  "gaz-hilarant": { des: "2027-02-01", vise: /PROTOXYDE D'AZOTE|L\.\s?3611-/, groupes: [
    [/PRODUIT DE CONSOMMATION COURANTE/, "Autre produit courant détourné"],
    [/PROVOCATION/, "Provocation à l'inhalation"],
    [/FERMETURE/, "Établissement fermé par arrêté"],
    [/VENTE|OFFRE|CESSION|DISTRIBUTION|IMPORTATION|EXPORTATION|FABRICATION/, "Vente et offre"],
    [/INHALATION|USAGE|CONSOMMATION|DETENTION|TRANSPORT|ACQUISITION|ACHAT/, "Usage, détention et transport"],
  ] },
  // Au 1er janvier 2027 : arrêt et stationnement à moins de 5 m avant un passage piéton
  "securite-routiere": { des: "2027-01-01", vise: /AMONT D'UN PASSAGE.*R\.\s?417-11/ },
};
export interface Ajout { n: number; groupe?: string }
/** Codes à ajouter au mémento ce jour-là. Un code déjà connu, même retiré par l'administrateur, n'est jamais remis. */
export function ajouts(id: string, natinfs: number[], rows: readonly (readonly [number, ...unknown[]])[], jour: string): Ajout[] {
  const c = CLASSEMENTS[id];
  if (!c || jour < c.des) return [];
  const connus = new Set([...natinfs, ...(GROUPES[id] ?? []).flatMap((g) => g.natinfs)]);
  return rows.filter((r) => !connus.has(r[0]) && c.vise.test(`${r[3]} ${r[4]}`)).map((r) => ({ n: r[0], groupe: rubrique(id, String(r[3])) }));
}
export const rubrique = (id: string, qualification: string) => CLASSEMENTS[id]?.groupes?.find(([mots]) => mots.test(qualification))?.[1];

/** Groupes du mémento, chacun du plus petit au plus grand numéro. Un code ajouté par l'administrateur reste visible, sous « Autres ». */
export function grouper(id: string, natinfs: number[], nouveaux: Ajout[] = []): Groupe[] | null {
  const g = GROUPES[id];
  if (!g) return null;
  const connus = new Set(g.flatMap((x) => x.natinfs)), autres = natinfs.filter((n) => !connus.has(n));
  const range = (titre?: string) => nouveaux.filter((a) => a.groupe === titre).map((a) => a.n);
  return [...g.map((x) => ({ ...x, natinfs: croissant([...x.natinfs.filter((n) => natinfs.includes(n)), ...range(x.titre)]) })), { titre: "Autres", natinfs: croissant([...autres, ...range()]) }].filter((x) => x.natinfs.length);
}
