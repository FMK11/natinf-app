import { LISTES_DEFAUT } from "@/data/contenus";
import { enregistrer, jourLocal, lire, lister, NORMALISER, type Genre } from "./carnet";
import { demander } from "@/components/dialogue";
import { autoriser, choisirDossier, DOSSIER_POSSIBLE, poignee } from "./exports";
import { depuisQuand, quandModifie, sauve } from "./modifs";
import { getUserLists, importLists } from "./lists";

/** Copie des données de l'utilisateur dans un fichier, pour réinstaller l'app ou changer d'appareil sans rien perdre. */
const FORMAT = "natinf-sauvegarde-1";

/** Extension propre à l'app : le fichier sert à tout remettre, pas à être lu. L'ancien nom reste reconnu. */
const FICHIER = "NAT-INF.sauvegarde", ANCIEN = "natinf-sauvegarde.json", ICI = "natinf-sauvegarde-ici", RAPPEL = "natinf-sauvegarde-rappel";

const lireTout = async () => {
  const [listes, dossiers, astreintes, notes, gavs] = await Promise.all([getUserLists(), lister("dossier"), lister("astreinte"), lister("note"), lister("gav")]);
  return { listes, dossiers, astreintes, notes, gavs };
};
async function contenu() { return JSON.stringify({ format: FORMAT, ...(await lireTout()) }); }

/** Ce que l'utilisateur a vraiment créé ou modifié, en mots. Vide : il n'y a rien à sauvegarder. */
export async function aSauver(): Promise<string[]> {
  const d = await lireTout(), dire = (n: number, un: string, des: string) => (n ? [`${n} ${n > 1 ? des : un}`] : []);
  const listes = d.listes.filter((l) => JSON.stringify(l) !== JSON.stringify(LISTES_DEFAUT.find((x) => x.id === l.id))).length;
  return [...dire(listes, "liste", "listes"), ...dire(d.dossiers.length, "dossier d'intervention", "dossiers d'intervention"), ...dire(d.astreintes.length, "journée d'astreinte", "journées d'astreinte"), ...dire(d.gavs.length, "garde à vue", "gardes à vue"), ...dire(d.notes.length, "note", "notes")];
}

/** `false` : rien à sauvegarder, ou l'utilisateur a renoncé. */
export async function sauvegarder(): Promise<boolean> {
  const quoi = await aSauver();
  if (!quoi.length) return false;
  if (!(await demander({ titre: "Créer une sauvegarde ?", texte: `Elle contiendra :\n${quoi.map((x) => `• ${x}`).join("\n")}\n\nCe fichier sert seulement à tout remettre dans l'app après une réinstallation ou sur un autre appareil. Il ne s'ouvre pas : pour lire ou imprimer vos notes, exportez-les en PDF.`, action: "Sauvegarder" }))) return false;
  const nom = `NAT-INF ${jourLocal()}.sauvegarde`, blob = new Blob([await contenu()], { type: "application/octet-stream" });
  const fichier = new File([blob], nom, { type: "application/octet-stream" });
  // Une app installée sur iPhone ne sait pas toujours télécharger : la feuille de partage propose « Enregistrer dans Fichiers ».
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.canShare?.({ files: [fichier] })) await navigator.share({ files: [fichier] });
  else {
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: nom }).click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
  sauve();
  return true;
}

async function ecrire(d: FileSystemDirectoryHandle, nom: string, texte: string) {
  const f = await (await d.getFileHandle(nom, { create: true })).createWritable();
  await f.write(texte); await f.close();
}

/** Copie tenue à jour dans le dossier d'exports. Ne demande jamais d'accès d'elle-même. `false` : pas de dossier ou accès à redonner. */
export async function copier(): Promise<boolean> {
  const d = await poignee();
  if (!d || !localStorage.getItem(ICI) || (await d.queryPermission({ mode: "readwrite" })) !== "granted") return false;
  if (!(await aSauver()).length) { sauve(); return true; }
  const avant = depuisQuand();
  await ecrire(d, FICHIER, await contenu());
  await d.removeEntry(ANCIEN).catch(() => undefined); // même contenu, sous son ancien nom
  if (depuisQuand() === avant) sauve();
  return true;
}
let minuteur = 0;
quandModifie(() => { clearTimeout(minuteur); minuteur = window.setTimeout(() => void copier().catch(() => undefined), 4000); });

/** Dossier tout juste choisi : une sauvegarde d'avant la désinstallation est proposée, et jamais écrasée. */
export async function adopter(d: FileSystemDirectoryHandle) {
  const ouvrir = (nom: string) => d.getFileHandle(nom).then(async (h) => (await h.getFile()).text(), () => "");
  const ancien = (await ouvrir(FICHIER)) || (await ouvrir(ANCIEN));
  if (ancien) {
    if (await demander({ titre: "Une sauvegarde est dans ce dossier", texte: "Elle contient des listes et des notes d'une installation précédente. Les remettre dans l'app ? La version la plus récente de chaque note est gardée.", action: "Restaurer", refus: "Non" })) {
      try { await demander({ titre: "Données remises", texte: await restaurer(ancien) }); } catch (e) { await demander({ titre: "Sauvegarde illisible", texte: (e as Error).message }); }
    }
    await ecrire(d, `NAT-INF ancienne ${Date.now()}.sauvegarde`, ancien);
  }
  localStorage.setItem(ICI, "1");
  await copier();
}

/** Au lancement : copie en silence si c'est possible, sinon rappel au plus une fois par semaine quand des notes n'existent que dans l'app. */
export async function veillerSauvegarde() {
  if (await copier().catch(() => false)) return;
  const depuis = depuisQuand(), SEMAINE = 7 * 864e5;
  if (!depuis || Date.now() - depuis < SEMAINE || Date.now() - Number(localStorage.getItem(RAPPEL) ?? 0) < SEMAINE || document.querySelector("dialog[open]")) return;
  if (!(await aSauver()).length) return sauve();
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

const tableau = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);

/** Le fichier peut venir de n'importe où : seuls les champs connus sont repris, au bon type. */
export async function restaurer(texte: string): Promise<string> {
  let brut: Record<string, unknown>;
  try { brut = JSON.parse(texte) as Record<string, unknown>; } catch { throw new Error("Ce fichier n'est pas une sauvegarde NAT-INF"); }
  if (brut?.format !== FORMAT) throw new Error("Ce fichier n'est pas une sauvegarde NAT-INF");
  await importLists(JSON.stringify(brut.listes ?? []));
  const lu = {
    dossier: tableau(brut.dossiers).map(NORMALISER.dossier).filter((d) => d.id),
    astreinte: tableau(brut.astreintes).map(NORMALISER.astreinte).filter((a) => a.id && /^\d{4}-\d\d-\d\d$/.test(a.date)),
    note: tableau(brut.notes).map(NORMALISER.note).filter((n) => /^\d{1,6}$/.test(n.id) && n.texte),
    gav: tableau(brut.gavs).map(NORMALISER.gav).filter((g) => g.id),
  };
  // La version la plus récente l'emporte sur celle du même nom
  const remettre = async <G extends Genre>(genre: G, l: (Parameters<typeof enregistrer<G>>[1])[]) => { for (const x of l) if (((await lire(genre, x.id))?.maj ?? 0) < x.maj) await enregistrer(genre, x); };
  await remettre("dossier", lu.dossier); await remettre("astreinte", lu.astreinte); await remettre("note", lu.note); await remettre("gav", lu.gav);
  const pl = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;
  return `Restauré : ${pl(tableau(brut.listes).length, "liste")}, ${pl(lu.dossier.length, "dossier")}, ${pl(lu.astreinte.length, "journée")} d'astreinte, ${lu.gav.length} garde${lu.gav.length > 1 ? "s" : ""} à vue, ${pl(lu.note.length, "note")}`;
}
