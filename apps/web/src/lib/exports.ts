import { createStore, get, set } from "idb-keyval";
import { demander } from "@/components/dialogue";
import { adopter } from "./sauvegarde";

/**
 * Exports PDF rangés dans un dossier choisi par l'utilisateur, pour pouvoir les retrouver et les supprimer depuis l'app.
 * Chrome et Edge laissent l'app écrire dans ce dossier. Safari et Firefox non : le PDF passe par le partage ou les téléchargements.
 */
interface Poignee extends FileSystemDirectoryHandle {
  keys(): AsyncIterableIterator<string>;
  queryPermission(o: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission(o: { mode: "readwrite" }): Promise<PermissionState>;
}
declare global { interface Window { showDirectoryPicker?: (o: { id?: string; mode?: "readwrite"; startIn?: string }) => Promise<Poignee> } }

export interface Fabrique { nom: string; blob: Blob }
export interface Export { nom: string; octets: number; date: number }
const magasin = createStore("natinf-exports", "exports");
const EXPLIQUE = "natinf-exports-explique";
export const DOSSIER_POSSIBLE = typeof window !== "undefined" && "showDirectoryPicker" in window;
export const NOM_CONSEILLE = "NAT-INF exports";

export const poignee = () => get<Poignee>("dossier", magasin).catch(() => undefined);
export const nomDuDossier = async () => (await poignee())?.name;
const liste = async () => (await get<Export[]>("liste", magasin)) ?? [];

export async function autoriser(d: Poignee) {
  return (await d.queryPermission({ mode: "readwrite" })) === "granted" || (await d.requestPermission({ mode: "readwrite" })) === "granted";
}

/** `undefined` : l'utilisateur a refermé le choix du dossier. */
export async function choisirDossier(): Promise<Poignee | undefined> {
  try {
    const d = await window.showDirectoryPicker!({ id: "natinf-exports", mode: "readwrite", startIn: "documents" });
    const ancien = await poignee();
    if (ancien && !(await ancien.isSameEntry(d))) await set("liste", [], magasin); // la liste décrit un seul dossier
    await set("dossier", d, magasin);
    await adopter(d);
    return d;
  } catch (e) { if ((e as DOMException).name === "AbortError") return undefined; throw e; }
}

/** Dossier prêt à écrire, `null` : enregistrement ordinaire, `undefined` : export abandonné. */
async function destination(): Promise<Poignee | null | undefined> {
  if (!DOSSIER_POSSIBLE) {
    if (localStorage.getItem(EXPLIQUE)) return null;
    const ok = await demander({ titre: "Ranger vos exports", texte: `Ce navigateur ne laisse pas l'app choisir le dossier à votre place.\n\nCréez un dossier « ${NOM_CONSEILLE} » sur votre appareil, dans Fichiers sur iPhone, et enregistrez-y chaque PDF. Vous pourrez tout supprimer d'un coup.`, action: "Continuer" });
    if (!ok) return undefined;
    localStorage.setItem(EXPLIQUE, "1");
    return null;
  }
  const d = await poignee();
  if (d) { if (await autoriser(d)) return d; }
  const ok = await demander({ titre: "Un dossier pour vos exports", texte: `Dans la fenêtre qui s'ouvre, créez un dossier, par exemple « ${NOM_CONSEILLE} », puis choisissez-le. Tous vos PDF y iront, et vous pourrez les supprimer depuis l'app.\n\nL'app y tient aussi une copie de vos listes, dossiers et notes, pour les retrouver après une désinstallation. Prenez un dossier qui n'est pas envoyé vers un service en ligne comme OneDrive.`, action: "Choisir le dossier", refus: "Sans dossier" });
  return ok ? choisirDossier() : null;
}

async function nomLibre(d: Poignee, nom: string) {
  const [, base, ext] = /^(.*)(\.\w+)$/.exec(nom)!;
  for (let k = 1; ; k++) {
    const essai = k === 1 ? nom : `${base}-${k}${ext}`;
    try { await d.getFileHandle(essai); } catch (e) { if ((e as DOMException).name === "NotFoundError") return essai; throw e; }
  }
}

function telecharger({ nom, blob }: Fabrique) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: nom }).click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

let enCours = false;
export async function exporter(fabriquer: () => Promise<Fabrique>) {
  if (enCours) return;
  enCours = true;
  try {
    const d = await destination();
    if (d === undefined) return;
    const f = await fabriquer();
    if (!d) {
      const fichier = new File([f.blob], f.nom, { type: "application/pdf" });
      if (!DOSSIER_POSSIBLE && navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [fichier] })) {
        const r = await navigator.share({ files: [fichier] }).then(() => "ok", (e: DOMException) => e.name);
        if (r === "ok" || r === "AbortError") return;
      }
      return telecharger(f);
    }
    try {
      await d.keys().next(); // un dossier déplacé ou supprimé se voit ici
      const nom = await nomLibre(d, f.nom), sortie = await (await d.getFileHandle(nom, { create: true })).createWritable();
      await sortie.write(f.blob); await sortie.close();
      await set("liste", [{ nom, octets: f.blob.size, date: Date.now() }, ...(await liste())], magasin);
      const ouvrir = await demander({ titre: "PDF enregistré", texte: `${nom}, dans le dossier « ${d.name} »`, action: "Ouvrir", refus: "Fermer" });
      if (ouvrir) { const url = URL.createObjectURL(f.blob); open(url, "_blank"); setTimeout(() => URL.revokeObjectURL(url), 60_000); }
    } catch {
      await set("dossier", undefined, magasin);
      telecharger(f);
      await demander({ titre: "Dossier introuvable", texte: "Le dossier choisi n'est plus accessible. Ce PDF est dans vos téléchargements. L'app vous redemandera un dossier au prochain export." });
    }
  } catch (e) {
    await demander({ titre: "Export impossible", texte: e instanceof Error ? e.message : String(e) });
  } finally { enCours = false; }
}

/** Seuls les fichiers créés par l'app sont listés : le reste du dossier n'est jamais touché. `null` : accès à redonner. */
export async function lireExports(autorise = false): Promise<Export[] | null> {
  const d = await poignee(), connus = await liste();
  if (!d || !connus.length) return [];
  if ((await d.queryPermission({ mode: "readwrite" })) !== "granted" && !(autorise && (await autoriser(d)))) return null;
  const la: Export[] = [];
  for (const x of connus) if (await d.getFileHandle(x.nom).then(() => true, () => false)) la.push(x);
  if (la.length !== connus.length) await set("liste", la, magasin);
  return la;
}
export async function supprimerExports(noms: string[]) {
  const d = await poignee();
  if (!d || !(await autoriser(d))) throw new Error("Accès au dossier refusé");
  for (const n of noms) await d.removeEntry(n).catch((e: DOMException) => { if (e.name !== "NotFoundError") throw e; });
  await set("liste", (await liste()).filter((x) => !noms.includes(x.nom)), magasin);
}
