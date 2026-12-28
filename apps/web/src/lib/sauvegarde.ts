import { enregistrer, jourLocal, lire, lister, type Astreinte, type Dossier, type Intervention, type Note } from "./carnet";
import { demander } from "@/components/dialogue";
import { autoriser, choisirDossier, DOSSIER_POSSIBLE, poignee } from "./exports";
import { depuisQuand, quandModifie, sauve } from "./modifs";
import { getUserLists, importLists } from "./lists";

/** Copie des données de l'utilisateur dans un fichier, pour réinstaller l'app ou changer d'appareil sans rien perdre. */
const FORMAT = "natinf-sauvegarde-1";

const FICHIER = "natinf-sauvegarde.json", ICI = "natinf-sauvegarde-ici", RAPPEL = "natinf-sauvegarde-rappel";

async function contenu() {
  const [listes, dossiers, astreintes, notes] = await Promise.all([getUserLists(), lister("dossier"), lister("astreinte"), lister("note")]);
  return JSON.stringify({ format: FORMAT, listes, dossiers, astreintes, notes });
}

export async function sauvegarder() {
  const nom = `natinf-sauvegarde-${jourLocal()}.json`, blob = new Blob([await contenu()], { type: "application/json" });
  const fichier = new File([blob], nom, { type: "application/json" });
  // Une app installée sur iPhone ne sait pas toujours télécharger : la feuille de partage propose « Enregistrer dans Fichiers ».
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.canShare?.({ files: [fichier] })) await navigator.share({ files: [fichier] });
  else {
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: nom }).click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
  sauve();
}

async function ecrire(d: FileSystemDirectoryHandle, nom: string, texte: string) {
  const f = await (await d.getFileHandle(nom, { create: true })).createWritable();
  await f.write(texte); await f.close();
}

/** Copie tenue à jour dans le dossier d'exports. Ne demande jamais d'accès d'elle-même. `false` : pas de dossier ou accès à redonner. */
export async function copier(): Promise<boolean> {
  const d = await poignee();
  if (!d || !localStorage.getItem(ICI) || (await d.queryPermission({ mode: "readwrite" })) !== "granted") return false;
  const avant = depuisQuand();
  await ecrire(d, FICHIER, await contenu());
  if (depuisQuand() === avant) sauve();
  return true;
}
let minuteur = 0;
quandModifie(() => { clearTimeout(minuteur); minuteur = window.setTimeout(() => void copier().catch(() => undefined), 4000); });

/** Dossier tout juste choisi : une sauvegarde d'avant la désinstallation est proposée, et jamais écrasée. */
export async function adopter(d: FileSystemDirectoryHandle) {
  const ancien = await d.getFileHandle(FICHIER).then(async (h) => (await h.getFile()).text(), () => "");
  if (ancien) {
    if (await demander({ titre: "Une sauvegarde est dans ce dossier", texte: "Elle contient des listes et des notes d'une installation précédente. Les remettre dans l'app ? La version la plus récente de chaque note est gardée.", action: "Restaurer", refus: "Non" })) {
      try { await demander({ titre: "Données remises", texte: await restaurer(ancien) }); } catch (e) { await demander({ titre: "Sauvegarde illisible", texte: (e as Error).message }); }
    }
    await ecrire(d, `natinf-sauvegarde-ancienne-${Date.now()}.json`, ancien);
  }
  localStorage.setItem(ICI, "1");
  await copier();
}

/** Au lancement : copie en silence si c'est possible, sinon rappel au plus une fois par semaine quand des notes n'existent que dans l'app. */
export async function veillerSauvegarde() {
  if (await copier().catch(() => false)) return;
  const depuis = depuisQuand(), SEMAINE = 7 * 864e5;
  if (!depuis || Date.now() - depuis < SEMAINE || Date.now() - Number(localStorage.getItem(RAPPEL) ?? 0) < SEMAINE || document.querySelector("dialog[open]")) return;
  localStorage.setItem(RAPPEL, String(Date.now()));
  const d = await poignee();
  const ok = await demander({ titre: "Mettre vos notes à l'abri", texte: `Des changements ne sont que dans l'app. La désinstaller pourrait les effacer.\n\n${DOSSIER_POSSIBLE ? (d ? `Redonnez l'accès au dossier « ${d.name} » : la copie se fera ensuite seule.` : "Choisissez un dossier : une copie s'y tiendra à jour toute seule.") : "Enregistrez un fichier de sauvegarde sur votre appareil."}`, action: DOSSIER_POSSIBLE ? (d ? "Redonner l'accès" : "Choisir le dossier") : "Sauvegarder", refus: "Plus tard" });
  if (!ok) return;
  try {
    if (!DOSSIER_POSSIBLE) await sauvegarder();
    else if (d) { if (await autoriser(d)) await copier(); }
    else await choisirDossier();
  } catch (e) { if ((e as Error).name !== "AbortError") await demander({ titre: "Sauvegarde impossible", texte: (e as Error).message }); }
}

const t = (v: unknown, max = 8000) => (typeof v === "string" ? v.slice(0, max) : "");
const codes = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is number => Number.isInteger(x) && x > 0) : []);
const tableau = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
const maj = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : Date.now());

/** Le fichier peut venir de n'importe où : seuls les champs connus sont repris, au bon type. */
export async function restaurer(texte: string): Promise<string> {
  let brut: Record<string, unknown>;
  try { brut = JSON.parse(texte) as Record<string, unknown>; } catch { throw new Error("Ce fichier n'est pas une sauvegarde NAT-INF"); }
  if (brut?.format !== FORMAT) throw new Error("Ce fichier n'est pas une sauvegarde NAT-INF");
  await importLists(JSON.stringify(brut.listes ?? []));
  const dossiers = tableau(brut.dossiers).filter((d) => t(d.id)).map((d): Dossier => ({ id: t(d.id, 40), titre: t(d.titre, 80), date: t(d.date, 10), heure: t(d.heure, 5), lieu: t(d.lieu, 160), faits: t(d.faits), observations: t(d.observations), natinfs: codes(d.natinfs), gav: t(d.gav, 16), maj: maj(d.maj) }));
  const astreintes = tableau(brut.astreintes).filter((a) => t(a.id) && /^\d{4}-\d\d-\d\d$/.test(t(a.date))).map((a): Astreinte => ({ id: t(a.id, 40), date: t(a.date, 10), service: t(a.service, 80), maj: maj(a.maj),
    interventions: tableau(a.interventions).map((i): Intervention => ({ id: t(i.id, 40), debut: t(i.debut, 5), fin: t(i.fin, 5), lieu: t(i.lieu, 160), objet: t(i.objet, 80), texte: t(i.texte), natinfs: codes(i.natinfs) })) }));
  const notes = tableau(brut.notes).filter((n) => /^\d{1,6}$/.test(t(n.id)) && t(n.texte)).map((n): Note => ({ id: t(n.id, 6), texte: t(n.texte, 4000), maj: maj(n.maj) }));
  // La version la plus récente l'emporte sur celle du même nom
  const plusRecente = async (genre: "dossier" | "astreinte" | "note", x: { id: string; maj: number }) => ((await lire(genre, x.id))?.maj ?? 0) < x.maj;
  for (const d of dossiers) if (await plusRecente("dossier", d)) await enregistrer("dossier", d);
  for (const a of astreintes) if (await plusRecente("astreinte", a)) await enregistrer("astreinte", a);
  for (const n of notes) if (await plusRecente("note", n)) await enregistrer("note", n);
  const pl = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;
  return `Restauré : ${pl(tableau(brut.listes).length, "liste")}, ${pl(dossiers.length, "dossier")}, ${pl(astreintes.length, "journée")} d'astreinte, ${pl(notes.length, "note")}`;
}
