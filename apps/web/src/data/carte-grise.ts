/** Rubriques et abréviations du certificat d'immatriculation, recopiées des annexes III, V et VI de l'arrêté du 9 février 2009. Un test les compare au texte officiel. */
export type Ligne = [code: string, nom: string];

export const RUBRIQUES: { titre: string; lignes: Ligne[] }[] = [
  { titre: "Immatriculation et titulaire", lignes: [
    ["A", "Numéro d'immatriculation"],
    ["B", "Date de la première immatriculation du véhicule"],
    ["C.1", "Nom, prénom et adresse dans l'Etat membre d'immatriculation à la date de délivrance du document du titulaire du certificat d'immatriculation"],
    ["C.3", "Nom, prénom et adresse dans l'Etat membre d'immatriculation à la date de délivrance du document de la personne physique ou morale pouvant disposer du véhicule à un titre juridique autre que celui de propriétaire"],
    ["C.4.a", "Mention précisant que le titulaire du certificat d'immatriculation est le propriétaire du véhicule"],
    ["C.4.1", "Mention précisant le nombre de personnes titulaires du certificat d'immatriculation dans le cas de multipropriété"],
  ] },
  { titre: "Caractéristiques du véhicule", lignes: [
    ["D.1", "Marque"],
    ["D.2", "Type, variante (si disponible), version (si disponible)"],
    ["D.2.1", "Code national d'identification du type (en cas de réception CE)"],
    ["D.3", "Dénomination commerciale"],
    ["E", "Numéro d'identification du véhicule"],
    ["F.1", "Masse en charge maximale techniquement admissible, sauf pour les motocycles (en kg)"],
    ["F.2", "Masse en charge maximale admissible du véhicule en service dans l'Etat membre d'immatriculation (en kg)"],
    ["F.3", "Masse en charge maximale admissible de l'ensemble en service dans l'Etat membre d'immatriculation (en kg)"],
    ["G", "Masse du véhicule en service avec carrosserie et dispositif d'attelage en cas de véhicule tracteur de catégorie autre que M1 (en kg)"],
    ["G.1", "Poids à vide national"],
    ["H", "Période de validité, si elle n'est pas illimitée"],
    ["I", "Date de l'immatriculation à laquelle se réfère le présent certificat"],
    ["J", "Catégorie du véhicule (CE)"],
    ["J.1", "Genre national"],
    ["J.2", "Carrosserie (CE)"],
    ["J.3", "Carrosserie (désignation nationale)"],
    ["K", "Numéro de réception par type (si disponible)"],
    ["P.1", "Cylindrée (en cm ³) (le cas échéant)"],
    ["P.2", "Puissance nette maximale (en kW) (si disponible)"],
    ["P.3", "Type de carburant ou source d'énergie"],
    ["P.6", "Puissance administrative nationale"],
    ["Q", "Rapport puissance/ masse en kW/ kg (uniquement pour les motocycles)"],
    ["S.1", "Nombre de places assises, y compris celle du conducteur"],
    ["S.2", "Nombre de places debout (le cas échéant)"],
    ["U.1", "Niveau sonore à l'arrêt (en dB [A])"],
    ["U.2", "Vitesse du moteur (en min-¹)"],
    ["V.7", "CO2 (en g/ km)"],
    ["V.9", "Indication de la classe environnementale de réception CE"],
    ["X.1", "Dates de contrôles techniques"],
  ] },
  { titre: "Taxes", lignes: [
    ["Y.1", "Montant de la taxe régionale en euros"],
    ["Y.2", "Montant de la taxe pour le développement des actions de formation professionnelle dans les transports en euros"],
    ["Y.3", "Montant de la taxe additionnelle CO2 ou montant de l'écotaxe en euros"],
    ["Y.4", "Montant de la taxe pour gestion du certificat d'immatriculation en euros"],
    ["Y.5", "Montant de la redevance pour acheminement du certificat d'immatriculation en euros"],
    ["Y.6", "Montant total des taxes et de la redevance en euros"],
  ] },
  { titre: "Mentions", lignes: [
    ["Z.1 à Z.4", "Mentions spécifiques"],
  ] },
];

/** Case P.3. */
export const ENERGIES: Ligne[] = [
  ["1A", "Mélange de gazole et gaz naturel (véhicule dual fuel type 1A)"],
  ["AC", "Air comprimé"],
  ["B1", "Biogazole B100 exclusif"],
  ["BH", "Biogazole B100 exclusif-électricité (hybride non-rechargeable)"],
  ["BL", "Biogazole B100 exclusif-électricité (hybride rechargeable)"],
  ["EE", "Essence électricité (hybride rechargeable)"],
  ["EG", "Bicarburation essence-GPL"],
  ["EH", "Essence-électricité (hybride non rechargeable)"],
  ["EL", "Electricité"],
  ["EM", "Bicarburation essence-gaz naturel et électricité (hybride rechargeable)"],
  ["EN", "Bicarburation essence-gaz naturel"],
  ["EP", "Bicarburation essence-gaz naturel et électricité (hybride non rechargeable)"],
  ["EQ", "Bicarburation essence-GPL et électricité (hybride non rechargeable)"],
  ["ER", "Bicarburation essence-GPL et électricité (hybride rechargeable)"],
  ["ES", "Essence"],
  ["ET", "Ethanol"],
  ["FE", "Superéthanol"],
  ["FG", "Bicarburation superéthanol-GPL"],
  ["FH", "Superéthanol-électricité (hybride non rechargeable)"],
  ["FL", "Superéthanol-électricité (hybride rechargeable)"],
  ["FM", "Bicarburation superéthanol-gaz naturel et électricité (hybride rechargeable)"],
  ["FN", "Bicarburation superéthanol-gaz naturel"],
  ["FP", "Bicarburation superéthanol-gaz naturel et électricité (hybride non rechargeable)"],
  ["FQ", "Bicarburation superéthanol-GPL et électricité (hybride non rechargeable)"],
  ["FR", "Bicarburation superéthanol-GPL et électricité (hybride rechargeable)"],
  ["G2", "Bicarburation gazole-GPL ou mode double carburant diesel/ GPL qui ne comporte pas de mode diesel seul"],
  ["GA", "Gazogène (*)"],
  ["GE", "Mélange gazogène-essence (*)"],
  ["GF", "Mélange de gazole et gaz naturel (dual fuel)"],
  ["GG", "Mélange gazogène-gazole (*)"],
  ["GH", "Gazole-électricité (hybride non rechargeable)"],
  ["GL", "Gazole-électricité (hybride rechargeable)"],
  ["GM", "Mélange de gazole et gaz naturel (dual fuel) et électricité (hybride rechargeable)"],
  ["GN", "Gaz naturel"],
  ["GO", "Gazole"],
  ["GP", "Gaz de pétrole liquéfié GPL (mélange spécial de butane et de propane, à l'exception des butane et propane commerciaux) utilisé en tant que carburant exclusif"],
  ["GQ", "Mélange de gazole et gaz naturel (dual fuel) et électricité (hybride non rechargeable)"],
  ["GZ", "Autres hydrocarbures gazeux comprimés"],
  ["H2", "Hydrogène"],
  ["HE", "Hydrogène-Electricité (hybride rechargeable)"],
  ["HH", "Hydrogène-Electricité (hybride non rechargeable)"],
  ["NE", "Gaz naturel-électricité (hybride rechargeable)"],
  ["NH", "Gaz naturel-électricité (hybride non rechargeable)"],
  ["PE", "Monocarburation GPL-électricité (hybride rechargeable)"],
  ["PH", "Monocarburation GPL-électricité (hybride non rechargeable)"],
  ["PL", "Pétrole lampant"],
];

/** Case J.1. */
export const GENRES: Ligne[] = [
  ["CAM", "Camions (véhicules d'un poids total autorisé en charge excédant 3 500 kg autres que les tracteurs routiers)"],
  ["CL", "Cyclomoteurs à deux roues ou cyclomoteurs non carrossés à trois roues"],
  ["CTTE", "Camionnettes (véhicules d'un poids total autorisé en charge inférieur ou égal à 3 500 kg autres que les tracteurs routiers)"],
  ["CYCL", "Cyclomoteurs à trois roues"],
  ["MAGA", "Machines agricoles automotrices"],
  ["MIAR", "Machines ou instruments remorqués"],
  ["MTL", "Motocyclettes légères"],
  ["MTT1", "Motocyclettes autres que motocyclettes légères, dont la puissance maximale nette CE ≤ 35 kW et dont la puissance maximale nette CE/ poids en ordre de marche ≤ 0,2 kW/ kg"],
  ["MTT2", "Autres motocyclettes"],
  ["QM", "Quadricycles à moteur"],
  ["REA", "Remorques agricoles"],
  ["REM", "Remorques routières"],
  ["RESP", "Remorques spécialisées"],
  ["RETC", "Remorques pour transports combinés"],
  ["SRAT", "Semi-remorques avant-train"],
  ["SREA", "Semi-remorques agricoles"],
  ["SREM", "Semi-remorques routières"],
  ["SRSP", "Semi-remorques spécialisées"],
  ["SRTC", "Semi-remorques pour transports combinés"],
  ["TCP", "Transports en commun de personnes"],
  ["TM", "Tricycles à moteur"],
  ["TRA", "Tracteurs agricoles"],
  ["TRR", "Tracteurs routiers"],
  ["VASP", "Véhicules automoteurs spécialisés"],
  ["VP", "Voitures particulières"],
];

/** Le même genre a d'autres seuils pour une moto plus ancienne (annexe V, I bis). */
export const PRECISIONS: Record<string, string> = { MTT1: "Moto non réceptionnée selon le règlement (UE) n° 168/2013 : 25 kW et 0,16 kW/ kg" };

/** Genres d'avant la nomenclature actuelle, encore lus sur d'anciennes cartes (annexe V, B) : ancien, puis en vigueur. */
export const GENRES_ANCIENS: [ancien: string, actuels: string[]][] = [
  ["MTL 1", ["MTL"]],
  ["MTL 2", ["MTL"]],
  ["MTL 3", ["MTL"]],
  ["MTTE", ["MTT1", "MTT2"]],
  ["TQM", ["TM", "QM"]],
  ["VTST", ["CTTE", "CAM"]],
  ["VTSU", ["CTTE", "VASP"]],
];
export const ANCIENS: Ligne[] = GENRES_ANCIENS.map(([a, b]) => [a, `Ancienne appellation, aujourd'hui ${b.join(" ou ")}`]);

/** Case J.3. */
export const CARROSSERIES: Ligne[] = [
  ["AMBULANC", "Ambulance (pour personne couchée)"],
  ["ATELIER", "Atelier"],
  ["BACHE", "Fourgon bâché avec parois rigides"],
  ["BAZ FOR", "Bazar forain"],
  ["BEN AMO", "Bennes amovibles"],
  ["BEN CERE", "Bennes céréalières"],
  ["BENNE", "Bennes basculantes de chantier et de travaux publics"],
  ["BETAIL", "Bétaillère"],
  ["BETON", "Bétonnière"],
  ["BOM", "Bennes à ordures ménagères"],
  ["BREAK", "Break"],
  ["BUGGY", "Buggy côte à côte"],
  ["BUS", "Autobus"],
  ["CABR", "Cabriolet"],
  ["CAR", "Autocar"],
  ["CARAVANE", "Caravane"],
  ["CARB LEG", "Citerne à hydrocarbures légers"],
  ["CARB LRD", "Citerne à hydrocarbures lourds"],
  ["CASIERS", "Casiers"],
  ["CHAR POR", "Chariot porteur"],
  ["CHAS-CAB", "Châssis-cabine"],
  ["CI", "Conduite intérieure"],
  ["CIALE", "Commerciale"],
  ["CIT ALIM", "Citerne à produits alimentaires"],
  ["CIT ALTD", "Citerne à produit alimentaire à température dirigée"],
  ["CIT BETA", "Citerne pour aliments du bétail"],
  ["CIT CHIM", "Citerne à produits chimiques"],
  ["CIT EAU", "Citerne à eau"],
  ["CIT GAZ", "Citerne à gaz liquéfiés"],
  ["CIT PULV", "Citerne à produits pulvérulents ou granulaires"],
  ["CIT VID", "Citerne à vidange"],
  ["DEPANNAG", "Dépannage"],
  ["DERIV VP", "Adaptation réversible dérivée de VP"],
  ["ENDURO", "Motocyclettes d'enduro"],
  ["FG BLIND", "Fourgon blindé"],
  ["FG FUNER", "Fourgon funéraire"],
  ["FG TD", "Fourgon à température dirigée"],
  ["FOURGON", "Fourgon avec parois et toit rigides"],
  ["GRUE", "Grue"],
  ["HANDICAP", "Handicapés"],
  ["INCENDIE", "Incendie"],
  ["MAGASIN", "Magasin"],
  ["NON SPEC", "Divers (non spécifiée)"],
  ["PLATEAU", "Plateau"],
  ["PLSC", "Carrosserie à parois latérales souples coulissantes"],
  ["PTE BAT", "Porte-bateau"],
  ["PTE FER", "Porte-fers"],
  ["PTE VOIT", "Porte-voitures"],
  ["QLEM", "Quadricycles légers pour le transport de personnes"],
  ["QLEMM", "Quadricycles légers pour le transport de marchandises"],
  ["QLEMP", "Quadricycles légers pour le transport de personnes"],
  ["QLOMM", "Quadricycles lourds pour le transport de marchandises"],
  ["QLOMP", "Quadricycles lourds pour le transport de personnes"],
  ["QUAD", "Quad routier léger"],
  ["QUADHR", "Quad tout-terrain lourd"],
  ["QUADLP1", "Quad routier lourd"],
  ["QUADLP2", "Quad routier lourd"],
  ["SANITAIR", "Sanitaire"],
  ["SAVOYARD", "Savoyardes"],
  ["SIDE-CAR", "Motocyclettes avec side-car intégré (véhicule à trois roues non symétriques)"],
  ["SOLO", "Motocyclettes sans side-car (solo)"],
  ["SOLO-SIDE-CAR", "Motocyclettes avec side-car adjoint"],
  ["TRAVAUX", "Travaux publics et industriels"],
  ["TRIAL", "Motocyclettes de trial"],
  ["VOIRIE", "Voirie"],
  ["VTTE", "Cyclomoteurs carrossés à trois roues pour le transport de personnes (voiturettes)"],
];

/** Mentions Z qui changent ce que l'on contrôle. */
export const MENTIONS: string[] = ["Véhicule agricole-numéro d'exploitation", "Véhicule de collection", "Véhicule de démonstration-date de fin de validité de l'usage", "Véhicule en transit temporaire-date de fin de validité de l'usage", "Véhicule importé en transit-date de fin de validité de l'usage", "Véhicule école", "TE possible", "TE exclusif", "Transport handicapé"];

/** Place des cases sur la carte, ligne par ligne, sur 4 colonnes : case et largeur. Relevée sur un spécimen de 2009. */
export const PLAN: [code: string, largeur: 1 | 2 | 3 | 4][][] = [
  [["A", 1], ["B", 3]],
  [["C.1", 4]], [["C.4.a", 4]], [["C.4.1", 4]], [["C.3", 4]],
  [["D.1", 4]], [["D.2", 2], ["D.2.1", 2]], [["D.3", 2], ["E", 2]],
  [["F.1", 1], ["F.2", 1], ["F.3", 2]], [["G", 1], ["G.1", 3]],
  [["J", 1], ["J.1", 1], ["J.2", 1], ["J.3", 1]], [["K", 4]],
  [["P.1", 1], ["P.2", 1], ["P.3", 1], ["P.6", 1]], [["Q", 1], ["S.1", 1], ["S.2", 1], ["U.1", 1]], [["U.2", 1], ["V.7", 1], ["V.9", 2]],
  [["X.1", 4]], [["Y.1", 1], ["Y.2", 3]], [["Y.3", 1], ["Y.4", 3]], [["Y.5", 1], ["Y.6", 3]],
  [["H", 4]], [["I", 4]], [["Z.1 à Z.4", 4]],
];

/** Rubrique qui se poursuit dans un autre outil. */
export const SUITE_RUBRIQUE: Record<string, { to: string; titre: string }> = {
  J: { to: "/outils/categories", titre: "Catégories de motos et scooters" },
  "X.1": { to: "/outils/controleTechnique", titre: "Délais du contrôle technique" },
};

export interface Delai { valeur: string; titre: string; detail: string; article: string }
export const PROVISOIRES: Delai[] = [
  { valeur: "1 mois", titre: "Coupon détachable rempli, ou certificat provisoire", detail: "Pour le nouveau propriétaire, à compter de la date de la cession", article: "C.ROUTE:R322-5" },
  { valeur: "1 mois", titre: "Déclaration de perte ou de vol", detail: "À compter de la date de la déclaration", article: "C.ROUTE:R322-10" },
  { valeur: "4 mois", titre: "Certificat provisoire WW", detail: "6 mois pour un véhicule neuf vendu incomplet aux fins de carrossage, une machine agricole automotrice ou un véhicule de catégorie R ou S", article: "ARRETE-IMMAT:8" },
  { valeur: "Année civile", titre: "Certificat W garage", detail: "Réservé aux professionnels. Un même numéro ne couvre jamais plusieurs véhicules en même temps", article: "ARRETE-IMMAT:ANNEXEIX" },
];
export const DEMARCHES: Delai[] = [
  { valeur: "5 jours", titre: "Certificat non présenté au contrôle", detail: "Pour le présenter, quand la personne y est invitée", article: "C.ROUTE:R233-1" },
  { valeur: "15 jours", titre: "Vente ou cession", detail: "L'ancien propriétaire la déclare", article: "C.ROUTE:R322-4" },
  { valeur: "1 mois", titre: "Achat d'un véhicule déjà immatriculé", detail: "Le nouveau propriétaire obtient un certificat à son nom", article: "C.ROUTE:R322-5" },
  { valeur: "1 mois", titre: "Changement de domicile", detail: "Le propriétaire le déclare", article: "C.ROUTE:R322-7" },
  { valeur: "1 mois", titre: "Véhicule transformé", detail: "Le propriétaire le déclare", article: "C.ROUTE:R322-8" },
];

export const INFRACTIONS: { titre: string; codes: number[] }[] = [
  { titre: "Présentation au contrôle", codes: [6204, 7554, 32028, 32029, 32030, 32031] },
  { titre: "Titulaire, vente et déclarations", codes: [6224, 6237, 6238, 6241, 7543, 7544, 7549, 33256, 33257] },
  { titre: "Titre provisoire et W garage", codes: [6234, 35861] },
  { titre: "Passagers en surnombre, case S.1", codes: [32933] },
  { titre: "Fausse déclaration", codes: [40275, 40276] },
];

const plat = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
const serre = (s: string) => plat(s).replace(/[^A-Z0-9]/g, "");
export type Trouve = { code: string; nom: string; case: string };
const TOUT: Trouve[] = [
  ...RUBRIQUES.flatMap((r) => r.lignes.map(([code, nom]) => ({ code, nom, case: "Case" }))),
  ...[[GENRES, "Case J.1, genre"], [ANCIENS, "Case J.1, genre"], [CARROSSERIES, "Case J.3, carrosserie"], [ENERGIES, "Case P.3, énergie"]].flatMap(([l, c]) => (l as Ligne[]).map(([code, nom]) => ({ code, nom, case: c as string }))),
];

/** Code exact d'abord, puis début de code, puis mots du libellé. « P3 », « p.3 » et « P 3 » se valent. */
export const chercheur = (tout: Trouve[]) => (q: string): Trouve[] => {
  const code = serre(q), mots = plat(q).split(/[^A-Z0-9]+/).filter(Boolean);
  if (!code) return [];
  const rang = (t: Trouve) => {
    const c = serre(t.code);
    if (c === code || (/^Z[1-4]$/.test(code) && t.code.startsWith("Z"))) return 0;
    if (c.startsWith(code)) return 1;
    return code.length > 2 && mots.every((m) => plat(t.nom).includes(m)) ? 2 : 3;
  };
  return tout.map((t) => [rang(t), t] as const).filter(([r]) => r < 3).sort((a, b) => a[0] - b[0]).map(([, t]) => t);
};
export const chercher = chercheur(TOUT);
