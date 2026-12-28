/** Art. 131-13 du code pénal, surveillé par la veille. */
export const AMENDE_MAX: Record<number, number> = { 1: 38, 2: 150, 3: 450, 4: 750, 5: 1500 };
/** Contraventions relues une à une : l'article fixe son propre montant, ou son texte manque et ne confirme pas la récidive. */
const MONTANT_PROPRE = new Set([1051, 1841, 1843, 2391, 2396, 3057, 3058, 3059, 3060, 4366, 4539, 9402, 9751, 9753, 9927, 11256, 11408, 12159, 12532, 13096, 21038, 24103]);
/** La liste NATINF et l'article officiel n'écrivent pas la même classe. */
const CLASSE_CONTREDITE = new Set([12506, 25945]);
/** Amende la plus haute d'une contravention (art. 131-13 et 131-41 du code pénal), et la règle qui la donne. Sans montant sûr : la raison seule. */
export function amendeContravention(d: { natinf: number; classe: number; qualification: string; repression: string }): { max?: number; regle: string } {
  if (CLASSE_CONTREDITE.has(d.natinf)) return { regle: "La liste NATINF et l'article n'indiquent pas la même classe : la peine se lit dans l'article." };
  if (MONTANT_PROPRE.has(d.natinf) || !AMENDE_MAX[d.classe]) return { regle: "Le montant de l'amende est fixé par l'article lui-même." };
  const recidive = d.classe === 5 && /RECIDIVE/.test(d.qualification), morale = /\bART\.131-41\b/.test(d.repression);
  const max = (recidive ? 3000 : AMENDE_MAX[d.classe]) * (morale ? 5 : 1);
  return { max, regle: morale ? "Personne morale : cinq fois le montant prévu pour une personne physique, article 131-41 du code pénal" : recidive ? "Personne physique en récidive, article 131-13 du code pénal" : "Personne physique, article 131-13 du code pénal, sauf texte particulier" };
}
