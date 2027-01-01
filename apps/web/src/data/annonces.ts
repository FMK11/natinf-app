/** Outils annoncés dans l'encart « Nouveautés » de l'accueil. N'y ajouter un outil qu'avec l'accord du responsable du site. */
export interface Annonce { id: string; le: string; titre: string; detail: string; lien: string }
export const ANNONCES_OUTILS: Annonce[] = [
  { id: "mentionsPermis", le: "2026-12-28", titre: "Mentions du permis", detail: "Le sens de chaque code du permis, de 01 à 109", lien: "/outils/mentionsPermis" },
  { id: "carteGrise", le: "2026-12-28", titre: "Carte grise", detail: "Cases, abréviations, délais et titres provisoires", lien: "/outils/carteGrise" },
  { id: "controleTechnique", le: "2026-12-28", titre: "Contrôle technique", detail: "Véhicules concernés et délais", lien: "/outils/controleTechnique" },
  { id: "categories", le: "2026-12-28", titre: "Motos et scooters", detail: "Reconnaître chaque catégorie", lien: "/outils/categories" },
];
