/** Contrôle technique et catégories de véhicules, relus dans les textes de SOURCES.controleTechnique et SOURCES.categories. */
const FICHIERS = import.meta.glob<string>("@/assets/vehicules/*.webp", { eager: true, query: "?url", import: "default" });
export const image = (id: string) => FICHIERS[`/src/assets/vehicules/${id}.webp`];

/** Photos libres de Wikimedia Commons : modèle, auteur, licence, page d'origine. */
const PHOTOS = {
  voiture: ["Peugeot 208", "Aethonatic", "CC0", "Peugeot_208_-_7_June_2026.jpg"],
  utilitaire: ["Citroën Berlingo fourgon", "Spielvogel", "CC0", "Citroen_Berlingo_2018_panel_van_left.jpg"],
  "camping-car": ["Camping-car", "Elgaard", "CC0", "Camping-Car_Park_Aramon_3.jpg"],
  camion: ["Scania et Volvo", "I13Robin", "CC0", "2023-10-30-lidoga-volvo-fh3-scania-r450s-2163.jpg"],
  autocar: ["Irisbus Magelys", "El monty", "domaine public", "Irisbus_Magelys_Busworld_2007.JPG"],
  "auto-ecole": ["Voiture d'auto-école", "Benoît Prieur", "CC0", "V%C3%A9hicule_d%27auto-%C3%A9cole,_rue_Georges_Girerd_(Belley).jpg"],
  depanneuse: ["Renault Master", "Guillaume Vachey", "CC0", "Renault_Master_Tow_truck_Renault_Service_(45830695931).jpg"],
  cyclomoteur: ["Peugeot 103 SX", "Jean-Noël Marchi", "CC0", "Peugeot_103_SX.jpg"],
  triporteur: ["Piaggio Ape 50", "Trop86", "CC0", "Piaggio_Ape_50_161524.jpg"],
  "scooter-125": ["Honda PS125i", "XeratorX", "CC0", "Honda_PS125i.jpg"],
  "moto-moyenne": ["Yamaha MT-07", "Tokumeigakarinoaoshima", "CC0", "YAMAHA_MT-07.JPG"],
  "moto-puissante": ["Yamaha YZF-R1", "TTTNIS", "domaine public", "2009_Yamaha_YZF-R1.jpg"],
  "scooter-3-roues": ["Piaggio MP3", "ChristopherMagoo", "domaine public", "Piaggio_mp3.jpg"],
  tricycle: ["Trike Harley-Davidson", "ChiemseeMan", "domaine public", "HarleyDavidson_Trike_2.JPG"],
  voiturette: ["Aixam A550", "Guillaume Vachey", "CC0", "Aixam_A550_(32549992298).jpg"],
  quad: ["Yamaha Grizzly", "Max312", "domaine public", "Quad_Yamaha_Grizzly.JPG"],
  "carte-grise": ["Carte grise française, volet avec la liste des cases", "Chatsam", "domaine public, recadrée", "Permis_carte_grise_et_verte_france.JPG"],
} as const;
export type IdPhoto = keyof typeof PHOTOS;
export const photo = (id: IdPhoto) => { const [modele, auteur, licence, page] = PHOTOS[id]; return { modele, auteur, licence, url: `https://commons.wikimedia.org/wiki/File:${page}` }; };

export interface Controle { nom: string; photo?: IdPhoto; categorie: string; premier: string; precision: string; ensuite: string; note?: string; article: string; codes: number[] }
export const CONTROLES: Controle[] = [
  { nom: "Voiture particulière", photo: "voiture", categorie: "M1, 3,5 t au plus", premier: "4 ans", precision: "Dans les 6 mois avant les 4 ans de la première mise en circulation", ensuite: "2 ans", article: "R. 323-22", codes: [12522] },
  { nom: "Utilitaire léger", photo: "utilitaire", categorie: "N1, 3,5 t au plus", premier: "4 ans", precision: "Dans les 6 mois avant les 4 ans de la première mise en circulation", ensuite: "2 ans", note: "En plus, un contrôle des émissions polluantes dans les 2 mois avant la fin de l'année qui suit chaque contrôle technique", article: "R. 323-22", codes: [12523] },
  { nom: "Deux-roues, trois-roues, voiturette et quad", photo: "scooter-125", categorie: "L1e à L7e", premier: "5 ans", precision: "Dans les 6 mois avant les 5 ans de la première mise en circulation", ensuite: "3 ans", note: "Immatriculé avant 2022 : voir le calendrier de départ plus bas", article: "R. 323-27", codes: [35613, 35614, 35615] },
  { nom: "Camping-car", photo: "camping-car", categorie: "M1, quel que soit le poids", premier: "4 ans", precision: "Dans les 6 mois avant les 4 ans de la première mise en circulation", ensuite: "2 ans", note: "Le code ci-dessous vise les véhicules de 3,5 t au plus", article: "R. 323-6 et R. 323-22", codes: [12522] },
  { nom: "Camion, tracteur routier et leur remorque", photo: "camion", categorie: "N2, N3, O3, O4, plus de 3,5 t", premier: "1 an", precision: "Au plus tard 1 an après la première immatriculation", ensuite: "1 an", note: "Même règle, quel que soit le poids, pour le transport de marchandises dangereuses", article: "R. 323-25", codes: [12525] },
  { nom: "Autobus et autocar", photo: "autocar", categorie: "Transport en commun", premier: "Avant de rouler", precision: "Attestation d'aménagement exigée avant la mise en circulation", ensuite: "6 mois", article: "R. 323-23", codes: [12520, 12524] },
  { nom: "Taxi et VTC", categorie: "Moins de 10 places", premier: "1 an", precision: "1 an après la première mise en circulation, ou tout de suite si le véhicule devient taxi ou VTC après ce délai", ensuite: "1 an", article: "R. 323-26 et annexe VIII", codes: [22735, 22736] },
  { nom: "Ambulance et transport sanitaire", categorie: "Terrestre, 3,5 t au plus", premier: "1 an", precision: "1 an après la première mise en circulation, ou tout de suite si cet usage commence après ce délai", ensuite: "1 an", article: "R. 323-26 et annexe VIII", codes: [22733, 22734] },
  { nom: "Auto-école", photo: "auto-ecole", categorie: "3,5 t au plus", premier: "4 ans", precision: "4 ans après la première mise en circulation", ensuite: "2 ans", article: "R. 323-26 et annexe VIII", codes: [22739] },
  { nom: "Dépanneuse", photo: "depanneuse", categorie: "3,5 t au plus", premier: "1 an", precision: "1 an après l'autorisation de mise en circulation, ou à la fin de validité du contrôle précédent si elle arrive avant", ensuite: "1 an", article: "R. 323-26 et annexe VIII", codes: [22740] },
];

export interface Categorie { nom: string; sigle: string; photos: IdPhoto[]; reperes: [string, string][]; permis?: string; article: string }
export const CATEGORIES: Categorie[] = [
  { nom: "Cyclomoteur à deux roues", sigle: "L1e", photos: ["cyclomoteur"], reperes: [["Vitesse", "45 km/h au plus"], ["Cylindrée", "50 cm³ au plus"], ["Puissance", "4 kW au plus"]], article: "4.1" },
  { nom: "Cyclomoteur à trois roues", sigle: "L2e", photos: ["triporteur"], reperes: [["Vitesse", "45 km/h au plus"], ["Cylindrée", "50 cm³ au plus, ou 500 cm³ en diesel"], ["Puissance", "4 kW au plus"]], article: "4.2" },
  { nom: "Moto légère ou scooter 125", sigle: "L3e-A1", photos: ["scooter-125"], reperes: [["Cylindrée", "125 cm³ au plus"], ["Puissance", "11 kW au plus"], ["Puissance / poids", "0,1 kW/kg au plus"]], permis: "A1, ou B depuis 2 ans avec la formation", article: "4.3.1" },
  { nom: "Moto ou scooter de puissance moyenne", sigle: "L3e-A2", photos: ["moto-moyenne"], reperes: [["Puissance", "35 kW au plus"], ["Puissance / poids", "0,2 kW/kg au plus"], ["Bridage", "Non dérivé d'un modèle de plus du double de sa puissance"]], permis: "A2", article: "4.3.2" },
  { nom: "Moto ou scooter puissant", sigle: "L3e-A3", photos: ["moto-puissante"], reperes: [["Puissance", "Au-dessus des limites A1 et A2"]], permis: "A", article: "4.3.3" },
  { nom: "Moto avec side-car", sigle: "L4e", photos: [], reperes: [["Places", "4 au plus, dont 2 dans le side-car"], ["Puissance", "Comme la moto : A1, A2 ou A3"]], permis: "A1, A2 ou A, selon la moto", article: "4.4" },
  { nom: "Tricycle à moteur", sigle: "L5e", photos: ["tricycle", "scooter-3-roues"], reperes: [["Roues", "3, hors cyclomoteur"], ["Masse en ordre de marche", "1 000 kg au plus"], ["L5e-A", "Personnes, 5 places au plus"], ["L5e-B", "Utilitaire, 2 places au plus"], ["Scooter à trois roues", "La case J donne sa catégorie"]], permis: "A1 jusqu'à 15 kW, A au-dessus", article: "4.5" },
  { nom: "Voiturette et quadricycle léger", sigle: "L6e", photos: ["voiturette"], reperes: [["Vitesse", "45 km/h au plus"], ["Poids à vide", "425 kg au plus"], ["Places", "2 au plus"], ["Puissance", "6 kW au plus avec habitacle fermé, 4 kW sinon"]], article: "4.6" },
  { nom: "Quad et quadricycle lourd", sigle: "L7e", photos: ["quad"], reperes: [["Poids à vide", "450 kg au plus pour les personnes, 600 kg pour les marchandises"], ["Quad de route (L7e-A)", "15 kW au plus"], ["Quad hors route (L7e-B)", "Conçu pour le hors route"], ["Avec habitacle (L7e-C)", "15 kW et 90 km/h au plus"]], permis: "B1", article: "4.7" },
];
