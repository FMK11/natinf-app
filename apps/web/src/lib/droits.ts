import { useAsync } from "./hooks";
/** Déclarations officielles des droits, copiées du ministère de la Justice par scripts/sync-droits.ts. */
export interface DocDroits { fichier: string; du: string; source: string; maj?: string }
export interface LangueDroits { nom: string; ici: string; code: string; docs: Record<string, DocDroits> }
export interface IndexDroits { source: string; controleLe: string; langues: LangueDroits[] }
export const MODELES: Record<string, string> = {
  commun: "Majeur, droit commun", organisee: "Criminalité organisée (706-73)", stups: "Trafic de stupéfiants", incorpore: "Stupéfiants in corpore", organisee2: "Délinquance organisée (706-73-1)",
  terrorisme: "Terrorisme", mineur: "Mineur de plus de 13 ans", mineur16: "Mineur de plus de 16 ans (706-73)", retenue: "Retenue, mineur de 10 à 13 ans", libre: "Audition libre, majeur",
};
const RACINE = `${import.meta.env.BASE_URL}data/droits/`;
export const adresseDroits = (f: string) => RACINE + f;
export const useDroits = () => useAsync(async () => { const r = await fetch(`${RACINE}index.json`); if (!r.ok) throw new Error("Droits indisponibles : ouvrez cette page une fois avec du réseau"); return (await r.json()) as IndexDroits; }, []);
/** Charge toute une langue, et le français, pour les lire sans réseau. */
export async function garderLangue(l: LangueDroits, fr?: LangueDroits) {
  const f = [...Object.values(l.docs), ...(fr && fr !== l ? Object.values(fr.docs) : [])];
  const r = await Promise.all(["index.json", ...f.map((d) => d.fichier)].map((x) => fetch(adresseDroits(x)).then((y) => y.ok, () => false)));
  if (r.includes(false)) throw new Error("Téléchargement incomplet, vérifiez le réseau");
}
