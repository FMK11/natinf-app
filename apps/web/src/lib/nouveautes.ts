import type { Annonce } from "../data/annonces.ts";
import type { NouvelleLoi } from "../data/nouvelles-lois.ts";

export const RUBRIQUES = { outils: "Outils", legislation: "Législation", natinf: "Infractions NATINF", informations: "Informations" } as const;
export type Rubrique = keyof typeof RUBRIQUES;
/** `id` en `perso-…` : écrite par l'administrateur. Les autres viennent de l'app et des sources officielles. */
export interface Nouveaute { id: string; rubrique: Rubrique; le: string; titre: string; detail: string; lien: string; natinfs: number[]; fin?: string | null }
/** Ligne de la table. `perso-…` : annonce. `modif:<id>` : version modifiée d'une nouveauté automatique. `suppr:<id>` : supprimée. `<id>` seul : masquée. */
export interface LigneNouveaute extends Nouveaute { masque: boolean }

/** Deux par rubrique : une nouvelle pousse la plus ancienne dehors. */
export const PAR_RUBRIQUE = 2;
const DUREE = 90, AVANCE = 60;
const decaler = (jour: string, n: number) => new Date(Date.parse(`${jour}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

interface Sources { outils: Annonce[]; lois: NouvelleLoi[]; changements?: { publieLe: string; changes: { n: number; type: string }[] } }

/** Nouveautés tirées de l'app et des sources officielles, sans intervention. */
export function automatiques({ outils, lois, changements }: Sources, jour: string): Nouveaute[] {
  const debut = decaler(jour, -DUREE), horizon = decaler(jour, AVANCE), out: Nouveaute[] = [];
  for (const o of outils) if (o.le <= jour && o.le >= debut) out.push({ id: `outil:${o.id}`, rubrique: "outils", le: o.le, titre: o.titre, detail: o.detail, lien: o.lien, natinfs: [] });
  for (const l of lois) {
    if (l.vigueur < debut || l.vigueur > horizon) continue;
    const reste = l.points.length - 1;
    out.push({ id: `loi:${l.numero}:${l.vigueur}`, rubrique: "legislation", le: l.vigueur, titre: l.points[0].titre, detail: reste > 0 ? `Et ${reste} autre${reste > 1 ? "s" : ""} changement${reste > 1 ? "s" : ""}` : "", lien: "/nouvelles-lois", natinfs: [...l.points[0].codes].sort((a, b) => a - b).slice(0, 1) });
  }
  // La liste officielle paraît quelques fois par an : la dernière reste jusqu'à la suivante
  const crees = changements?.changes.filter((c) => c.type === "ajout").map((c) => c.n).sort((a, b) => a - b) ?? [];
  if (changements && crees.length) out.push({ id: `natinf:${changements.publieLe}`, rubrique: "natinf", le: changements.publieLe, titre: `${crees.length} infraction${crees.length > 1 ? "s créées" : " créée"}`, detail: "", lien: "/changements", natinfs: crees.slice(0, 3) });
  return out;
}

const enCours = (x: Nouveaute, jour: string) => x.le <= jour && (!x.fin || x.fin >= jour);

/** Nouveautés automatiques après les choix de l'administrateur : supprimées retirées, modifiées remplacées. L'identifiant d'origine est gardé. */
export function appliquer(autos: Nouveaute[], lignes: LigneNouveaute[]): Nouveaute[] {
  const par = new Map(lignes.map((l) => [l.id, l]));
  return autos.filter((x) => !par.has(`suppr:${x.id}`)).map((x) => { const m = par.get(`modif:${x.id}`); return m ? { ...m, id: x.id } : x; });
}

/** Contenu de l'encart : rubriques non vides seulement, annonces de l'administrateur d'abord, puis les plus récentes. */
export function composer(autos: Nouveaute[], lignes: LigneNouveaute[], jour: string): [Rubrique, Nouveaute[]][] {
  const masques = new Set(lignes.filter((l) => l.masque).map((l) => l.id));
  const retenues = appliquer(autos, lignes);
  const perso = lignes.filter((l) => l.id.startsWith("perso-") && !l.masque && enCours(l, jour)), recentes = (a: Nouveaute, b: Nouveaute) => b.le.localeCompare(a.le);
  return (Object.keys(RUBRIQUES) as Rubrique[]).flatMap((r): [Rubrique, Nouveaute[]][] => {
    const items = [...perso.filter((x) => x.rubrique === r).sort(recentes), ...retenues.filter((x) => x.rubrique === r && !masques.has(x.id) && (!x.fin || x.fin >= jour)).sort(recentes)].slice(0, PAR_RUBRIQUE);
    return items.length ? [[r, items]] : [];
  });
}

/** Nouveautés déjà ouvertes, sur cet appareil. Les plus anciennes sortent : elles ne sont plus affichées depuis longtemps. */
export const marquer = (lues: string[], ids: string[]) => [...new Set([...lues, ...ids])].slice(-80);

/** Page de l'app ou adresse https, rien d'autre. */
export const lienValide = (s: string) => s === "" || /^\/(?!\/)\S*$/.test(s) || /^https:\/\/[^\s/]+\.\S+$/.test(s);
