/** Retraits de 6 et 9 points. Codes et citations contrôlés contre les articles par tests/points.test.ts. */
export interface Groupe { titre: string; natinfs: number[] }
export interface Regle { valeur: string; titre: string; citation: string; article: string; note?: string }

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
};

/** Quand le retrait devient réel, et combien de points porte le permis. */
export const SOURCES_POINTS = ["C.ROUTE:L223-1", "C.ROUTE:L223-2", "C.ROUTE:R223-1", "C.ROUTE:L232-3", "C.ROUTE:L235-1", "C.ROUTE:L237-1"];

/** Groupes du mémento. Un code ajouté par l'administrateur reste visible, sous « Autres ». */
export function grouper(id: string, natinfs: number[]): Groupe[] | null {
  const g = GROUPES[id];
  if (!g) return null;
  const connus = new Set(g.flatMap((x) => x.natinfs)), autres = natinfs.filter((n) => !connus.has(n));
  return [...g.map((x) => ({ ...x, natinfs: x.natinfs.filter((n) => natinfs.includes(n)) })), { titre: "Autres", natinfs: autres }].filter((x) => x.natinfs.length);
}
