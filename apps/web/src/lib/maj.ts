import { useSyncExternalStore } from "react";
import { demander } from "@/components/dialogue";
import { getBase } from "./data";

/**
 * Mise à jour sans quitter le site. Le nouveau service worker télécharge toute la nouvelle version puis attend :
 * rien ne change à l'écran avant l'accord de l'utilisateur, et un téléchargement incomplet laisse l'ancienne version en place.
 */
type Etat = { type: "app" | "donnees"; date?: string } | null;
interface Fiche { version: string; icones: string; nouveautes: string[] }
declare const __VERSION_APP__: string, __ICONES__: string;
export const VERSION = __VERSION_APP__;
const FAITE = "natinf-maj-faite", SECOURS = "natinf-maj-secours", HEURE = 3_600_000;

let etat: Etat = null, attente: ServiceWorker | null = null, enCours = false, proposee = false;
let reg: ServiceWorkerRegistration | null = null, dernier = Date.now();
const subs = new Set<() => void>();
const poser = (e: Etat) => { etat = e; subs.forEach((f) => f()); };
export const useMaj = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => etat);

/** La page vient-elle déjà de cette version ? Cas d'une page ouverte sans passer par le service worker. */
const memeVersion = (sw: ServiceWorker) => new Promise<boolean>((ok) => {
  const c = new MessageChannel(), script = document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src.split("/").pop();
  c.port1.onmessage = (e) => ok(e.data === true);
  setTimeout(() => ok(false), 2000);
  sw.postMessage({ type: "contient", script }, [c.port2]);
});

const saisieEnCours = () => [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("main input:not([type=checkbox],[type=radio]), main textarea")].some((c) => c.value.trim() !== "");

/** Refusée ou ignorée, la mise à jour s'installe quand l'utilisateur quitte l'app. */
function enPartant() {
  const activer = () => { if (attente?.state === "installed") attente.postMessage({ type: "activer" }); };
  addEventListener("pagehide", activer);
  // Une app mise en arrière-plan ne se ferme pas vraiment : après une minute d'absence, elle se met à jour, sauf si un texte est en cours de saisie.
  let parti = 0, minuteur = 0;
  const absent = () => { if (etat?.type === "app" && parti && Date.now() - parti >= 60_000 && !saisieEnCours()) appliquer(); };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") { parti = Date.now(); minuteur = window.setTimeout(absent, 60_500); }
    else { clearTimeout(minuteur); absent(); parti = 0; }
  });
}

async function prete(sw: ServiceWorker) {
  if (await memeVersion(sw)) { sw.postMessage({ type: "activer" }); return; }
  attente = sw;
  poser({ type: "app" });
  const saisie = saisieEnCours() || document.activeElement instanceof HTMLTextAreaElement || document.activeElement instanceof HTMLInputElement;
  // Une saisie ou une autre fenêtre en cours : le bandeau suffit, sans interrompre.
  if (!proposee && !saisie && !document.querySelector("dialog[open]")) { proposee = true; await proposer(); }
}

const fiche = () => fetch(`${import.meta.env.BASE_URL}version.json`, { cache: "no-store" }).then((r) => (r.ok ? (r.json() as Promise<Fiche>) : null)).catch(() => null);

export async function proposer() {
  if (etat?.type === "donnees") return appliquer();
  const f = await fiche(), ios = /iPhone|iPad|iPod/.test(navigator.userAgent) && (navigator as { standalone?: boolean }).standalone;
  const texte = [
    f?.nouveautes.length ? f.nouveautes.map((n) => `• ${n}`).join("\n") : "",
    "Vos listes et vos réglages sont conservés. Un texte en cours de saisie sera effacé.\n« Plus tard » : la mise à jour se fera quand vous quitterez l'app.",
    f && f.icones !== __ICONES__ ? (ios ? "Le logo change aussi. Sur iPhone, l'icône de l'écran d'accueil demande une réinstallation : l'app vous guidera sans perte de données." : "Le logo change aussi. L'icône de l'écran d'accueil peut suivre quelques jours plus tard.") : "",
  ].filter(Boolean).join("\n\n");
  if (await demander({ titre: f ? `Version ${f.version} disponible` : "Nouvelle version disponible", texte, action: "Mettre à jour", refus: "Plus tard" })) appliquer();
}

/**
 * Le logo d'une app installée appartient au système : aucun site ne peut le remplacer lui-même.
 * L'adresse des icônes change avec le logo, ce qui fait relire le manifeste à Chrome et Edge. L'iPhone, lui, garde l'ancien.
 * L'app retient donc le logo avec lequel elle a été installée, et prévient une fois quand il ne correspond plus.
 */
const LOGO = "natinf-logo-installe";
addEventListener("appinstalled", () => localStorage.setItem(LOGO, __ICONES__));
function verifierLogo(premierLancement: boolean) {
  const apple = (navigator as { standalone?: boolean }).standalone === true;
  if (!apple && !matchMedia("(display-mode: standalone)").matches) return;
  if (localStorage.getItem(LOGO) === __ICONES__) return;
  if (premierLancement) return localStorage.setItem(LOGO, __ICONES__);
  setTimeout(async () => {
    if (document.querySelector("dialog[open]")) return; // retenté au prochain lancement
    localStorage.setItem(LOGO, __ICONES__);
    const android = /Android/.test(navigator.userAgent), titre = "Le logo de NAT-INF a changé";
    if (android) await demander({ titre, texte: "L'app est à jour. Android remplacera l'icône de lui-même, app fermée et en Wi-Fi, en général sous quelques jours. Vous n'avez rien à faire." });
    else if (!apple) await demander({ titre, texte: "L'app est à jour. Pour le logo, ouvrez le menu ⋮ de la fenêtre et acceptez la mise à jour de l'application si le navigateur la propose. Vos données ne bougent pas." });
    else if (await demander({ titre, texte: "L'app est à jour. Si l'icône de votre écran d'accueil est encore l'ancienne, l'iPhone la garde tant que l'app n'est pas réinstallée.\n\nRetirer l'app efface vos listes et vos notes : l'app vous aide à les sauvegarder, puis à les remettre.", action: "Réinstaller", refus: "Laisser ainsi" })) location.hash = "#/stockage?reinstaller=1";
  }, 3000);
}

function recharger() { sessionStorage.setItem(FAITE, "1"); location.reload(); }
export function appliquer() {
  enCours = true;
  if (!attente || attente.state === "activated") return recharger();
  attente.postMessage({ type: "activer" });
  setTimeout(recharger, 8000); // si l'activation reste muette, le rechargement prend quand même la nouvelle version
}

/** Renvoie vrai si une nouveauté attend. */
export async function verifier(): Promise<boolean> {
  dernier = Date.now();
  if (reg) {
    await reg.update();
    const sw = reg.installing;
    if (sw) await new Promise<void>((ok) => { sw.addEventListener("statechange", () => ok()); setTimeout(ok, 30_000); });
  }
  if (!etat) {
    const v = await fetch(`${import.meta.env.BASE_URL}data/veille.json`, { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(); return r.json() as Promise<{ natinfPublieLe: string }>; });
    if (v.natinfPublieLe !== (await getBase()).publieLe) poser({ type: "donnees", date: v.natinfPublieLe });
  }
  return etat !== null;
}

/** Vrai une seule fois, au premier affichage après une mise à jour. */
export const vientDEtreMisAJour = (() => { const x = sessionStorage.getItem(FAITE) !== null; sessionStorage.removeItem(FAITE); return x; })();

export function surveiller(premiereFois: () => void) {
  // Un onglet resté sur l'ancienne version peut demander un fichier retiré du serveur : un seul rechargement automatique.
  addEventListener("vite:preloadError", (e) => {
    if (sessionStorage.getItem(SECOURS) || !navigator.onLine) return;
    e.preventDefault(); sessionStorage.setItem(SECOURS, "1"); location.reload();
  });
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  let installe = Boolean(navigator.serviceWorker.controller);
  verifierLogo(!installe);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (enCours) return recharger();
    if (!installe) { installe = true; premiereFois(); return; }
    if (etat?.type === "app") { attente = null; poser({ type: "app" }); } // mis à jour depuis un autre onglet : il reste à recharger
  });
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((r) => {
    reg = r;
    const suivre = (sw: ServiceWorker | null) => sw?.addEventListener("statechange", () => { if (sw.state === "installed" && navigator.serviceWorker.controller) void prete(sw); });
    if (r.waiting && navigator.serviceWorker.controller) void prete(r.waiting);
    suivre(r.installing);
    r.addEventListener("updatefound", () => suivre(r.installing));
  }).catch(() => {}); // sans lui, l'app marche en ligne seulement
  const revoir = () => { if (document.visibilityState === "visible" && navigator.onLine && Date.now() - dernier > HEURE) verifier().catch(() => undefined); };
  document.addEventListener("visibilitychange", revoir);
  addEventListener("online", revoir);
  enPartant();
  setInterval(revoir, HEURE / 4);
}
