import { ListChecks, Bike, Bus, Car, ClipboardCheck, Clock, Coins, FileSearch, Flame, Gauge, Gavel, Hourglass, IdCard, Landmark, Leaf, Megaphone, PawPrint, Pill, Rows3, ScanText, Scale, Shield, ShieldAlert, ShoppingBag, Store, Trees, Users, Wind, Wine, Zap, type LucideIcon } from "lucide-react";

/** Icône par rubrique, commune à l'accueil, à Parcourir, aux mémentos et aux outils. */
export const ICONES: Record<string, LucideIcon> = {
  "police-municipale": Store, "gendarmerie-police": Shield, environnement: Leaf, douanes: ShoppingBag, transports: Bus, justice: Gavel,
  route: Car, personnes: Users, biens: Landmark, stupefiants: Pill, animaux: PawPrint, armes: ShieldAlert, urbanisme: Store,
  "securite-routiere": Gauge, "alcool-stupefiants": Wine, "ordre-public": Megaphone, "atteintes-courantes": Users, "six-points": IdCard, "six-points-accidents": Car, "deux-roues": Bike, "inter-files": Rows3, "conduite-acrobatique": Zap, "gaz-hilarant": Wind,
  a_la_volee: Car, route_cl1_4: Gauge, maintien_ordre: Megaphone, incendie_foret: Flame, foret: Trees,
  vitesse: Gauge, alcoolemie: Wine, amendes: Coins, retention: IdCard, controleTechnique: ClipboardCheck, categories: Bike, carteGrise: ScanText, mentionsPermis: ListChecks, prescription: Hourglass, delais: Clock, enquete: FileSearch,
};
export const ICONE_DEFAUT = Scale;
export const icone = (id: string) => ICONES[id] ?? ICONE_DEFAUT;
