import { useSyncExternalStore } from "react";
import { active, echeance, etapeSuivante, SEUILS, type GardeAVue } from "./gav";

/**
 * Alertes app fermée. Le serveur ne reçoit que l'adresse technique de l'appareil et des heures : ni compte, ni texte.
 * Le texte affiché vient d'une copie locale lue par le service worker (`src/sw.js`).
 */
const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined, KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const PUSH_POSSIBLE = Boolean(URL_ && KEY) && typeof window !== "undefined" && "PushManager" in window && "serviceWorker" in navigator && "Notification" in window;
const ACTIF = "natinf-push", ENVOYE = "natinf-push-envoye", MIN = 60_000;
const subs = new Set<() => void>();
const signaler = () => subs.forEach((f) => f());
export const pushActif = () => PUSH_POSSIBLE && localStorage.getItem(ACTIF) === "1" && Notification.permission === "granted";
/** Vrai si le serveur connaît bien les dernières heures d'alerte. */
export const pushAJour = () => pushActif() && localStorage.getItem(ENVOYE) !== null;
export const usePush = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => (pushAJour() ? "ok" : pushActif() ? "attente" : "non"));

/** Heures d'alerte à venir, pour toutes les mesures en cours. */
export const heures = (l: GardeAVue[], maintenant = Date.now()) => [...new Set(l.filter(active).flatMap((g) => SEUILS.map((m) => echeance(g) - m * MIN)))].filter((t) => t > maintenant).sort((a, b) => a - b).slice(0, 39);

async function appeler(adresse: string, quand: number[]) {
  // Sans la session du compte : l'appareil ne peut pas être rattaché à un utilisateur
  const r = await fetch(`${URL_}/rest/v1/rpc/programmer_rappels`, { method: "POST", headers: { apikey: KEY!, "Content-Type": "application/json" }, body: JSON.stringify({ p_adresse: adresse, p_quand: quand.map((t) => new Date(t).toISOString()) }) });
  if (!r.ok) throw new Error(r.status === 404 ? "Alertes pas encore activées : l'administrateur doit coller rappels.sql dans Supabase" : "Le serveur d'alertes ne répond pas, réessayez");
}
const octets = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function abonner() {
  const r = await fetch(`${URL_}/functions/v1/rappeler`, { headers: { apikey: KEY! } }).catch(() => null);
  if (!r) throw new Error("Connexion impossible, vérifiez le réseau");
  if (!r.ok) throw new Error("Alertes pas encore activées : l'administrateur doit déployer la fonction rappeler dans Supabase");
  const cle = octets(((await r.json()) as { cle: string }).cle), reg = await navigator.serviceWorker.ready;
  await (await reg.pushManager.getSubscription())?.unsubscribe(); // un abonnement fait avec une autre clé serait refusé
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cle });
}
/** Ce que le service worker affichera, écrit avant l'envoi des heures. */
async function noter(l: GardeAVue[], essai = 0) {
  const c = await caches.open("natinf-rappels");
  await c.put("gav", new Response(JSON.stringify({ essai, mesures: l.filter(active).map((g) => ({ id: g.id, rang: g.rang, fin: echeance(g), suite: Boolean(etapeSuivante(g)) })) })));
}

let suite: Promise<unknown> = Promise.resolve();
/** Tient le serveur à jour après chaque changement. Sans réseau, l'envoi est refait au contrôle suivant. */
export function planifier(l: GardeAVue[], essai = 0): Promise<void> {
  const p = suite.then(async () => {
    if (!pushActif()) return;
    const quand = heures(l), cle = quand.join();
    // Une heure qui vient de passer ne compte pas : renvoyer la liste effacerait l'alerte en train de partir
    const envoye = localStorage.getItem(ENVOYE), now = Date.now();
    if (!essai && envoye !== null && envoye.split(",").filter((t) => Number(t) > now).join() === cle) return;
    if (!essai) localStorage.removeItem(ENVOYE);
    await noter(l, essai);
    const reg = await navigator.serviceWorker.ready, s = (await reg.pushManager.getSubscription()) ?? (await abonner());
    await appeler(s.endpoint, essai ? [essai, ...quand].sort((a, b) => a - b) : quand);
    localStorage.setItem(ENVOYE, cle);
  }).finally(signaler);
  suite = p.catch(() => undefined);
  return p;
}
export async function activerPush(l: GardeAVue[]) {
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications refusées : autorisez-les dans les réglages de l'appareil");
  await abonner();
  localStorage.setItem(ACTIF, "1"); localStorage.removeItem(ENVOYE);
  try { await planifier(l); } catch (e) { localStorage.removeItem(ACTIF); signaler(); throw e; }
}
/** Une vraie alerte dans une minute, pour vérifier l'appareil app fermée. */
export const essayerPush = (l: GardeAVue[]) => planifier(l, Date.now() + MIN);
export async function arreterPush() {
  const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (s) { await appeler(s.endpoint, []); await s.unsubscribe(); }
  localStorage.removeItem(ACTIF); localStorage.removeItem(ENVOYE); await caches.delete("natinf-rappels"); signaler();
}
