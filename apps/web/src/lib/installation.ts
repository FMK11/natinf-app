import { useSyncExternalStore } from "react";
import { demander } from "@/components/dialogue";

interface PromptEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
const FAIT = "natinf-installee";
let invite: PromptEvent | null = null;
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());
// L'événement arrive avant le premier rendu : il est retenu ici. S'il revient, l'app n'est plus installée.
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); invite = e as PromptEvent; localStorage.removeItem(FAIT); notify(); });
addEventListener("appinstalled", () => { invite = null; localStorage.setItem(FAIT, "1"); notify(); });

const ouverteEnApp = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const estIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Vrai tant que l'app peut encore être installée sur cet appareil. */
export const useInstallable = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => !ouverteEnApp() && localStorage.getItem(FAIT) === null);

/** Fenêtre d'installation du navigateur si elle existe, sinon la marche à suivre pour ce navigateur. */
export async function installer() {
  if (invite) { const e = invite; invite = null; await e.prompt(); return; }
  await demander({
    titre: "Installer NAT-INF",
    texte: estIos
      ? "1. Ouvrez cette page dans Safari.\n2. Touchez Partager, le carré avec une flèche vers le haut.\n3. Choisissez « Sur l'écran d'accueil », puis Ajouter."
      : "1. Ouvrez le menu du navigateur.\n2. Choisissez « Installer l'application » ou « Ajouter à l'écran d'accueil ».\n\nSur ordinateur, Chrome et Edge le proposent. Firefox ne le permet pas.",
  });
}

/** Adresse à communiquer. Se règle dans GitHub (variable ADRESSE) quand le nom de domaine est en service. */
export const ADRESSE: string = import.meta.env.VITE_ADRESSE || "is.gd/natinf";
export async function partager(): Promise<"partage" | "copie" | "refus"> {
  const url = `https://${ADRESSE}`;
  if (navigator.share && navigator.maxTouchPoints > 0) return navigator.share({ title: "NAT-INF", text: "Codes NATINF et textes de loi, même sans réseau", url }).then(() => "partage" as const, () => "refus" as const);
  return navigator.clipboard.writeText(url).then(() => "copie" as const, () => "refus" as const);
}
