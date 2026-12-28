/** Date de la première modification non encore sauvegardée hors du navigateur. */
const CLE = "natinf-a-sauver";
let enregistre = false;
const suites = new Set<() => void>();
export const quandModifie = (f: () => void) => { suites.add(f); };
export const depuisQuand = () => Number(localStorage.getItem(CLE) ?? 0);
export function modifie() {
  if (!depuisQuand()) localStorage.setItem(CLE, String(Date.now()));
  // Demande au navigateur de ne pas effacer les données de lui-même quand la place manque
  if (!enregistre) { enregistre = true; void navigator.storage?.persist?.().catch(() => undefined); }
  suites.forEach((f) => f());
}
export const sauve = () => localStorage.removeItem(CLE);
