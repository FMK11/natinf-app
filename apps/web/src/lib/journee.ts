/** Journée d'astreinte : 24 heures, clôturée à la main, encore modifiable 72 heures, puis verrouillée. */
export interface Journee { date: string; debut: string; /** Horodatage de la clôture, 0 tant qu'elle est ouverte */ close: number; /** Fin de la réouverture accordée par l'administrateur */ rouvert: number }
export const DELAI = 72 * 3_600_000, REOUVERTURE = 24;

export const debutDe = (j: Pick<Journee, "date" | "debut">) => new Date(`${j.date}T${j.debut || "00:00"}`).getTime();
export const finDe = (j: Pick<Journee, "date" | "debut">) => debutDe(j) + 24 * 3_600_000;
/** Dernier instant où une journée clôturée peut encore changer. */
export const limite = (j: Journee) => Math.max(j.close + DELAI, j.rouvert);
export function statut(j: Journee, maintenant = Date.now()): "ouverte" | "close" | "verrouillee" {
  if (!j.close) return "ouverte";
  return maintenant <= limite(j) ? "close" : "verrouillee";
}
/** Une journée commencée à 8 h finit le lendemain à 8 h : 02:30 tombe donc le jour suivant. */
export function jourDe(j: Pick<Journee, "date" | "debut">, heure: string): string {
  if (!j.date || !heure || !j.debut || heure >= j.debut) return j.date;
  const d = new Date(`${j.date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
