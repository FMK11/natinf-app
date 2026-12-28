import { useEffect, useState, useSyncExternalStore } from "react";
import { demander } from "@/components/dialogue";
import { lister } from "./carnet";
import { active, echeance, enHeures, etatGav, rappelDu, type GardeAVue } from "./gav";
import { quandModifie } from "./modifs";
import { planifier, pushAJour } from "./push";

/** Gardes à vue en cours, tenues à jour pour l'en-tête et les rappels. */
let actives: GardeAVue[] = [];
const subs = new Set<() => void>();
async function relire() {
  actives = (await lister("gav").catch(() => [])).filter(active).sort((a, b) => echeance(a) - echeance(b));
  subs.forEach((f) => f());
  void planifier(actives).catch(() => undefined); // sans réseau : refait au contrôle suivant
}
let pret = false;
function demarrer() { if (pret) return; pret = true; void relire(); quandModifie(() => void relire()); }
export function useGavs() {
  useEffect(demarrer, []);
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => actives);
}
/** Heure courante, relue assez souvent pour un affichage à la minute. */
export function useMaintenant(pas = 10_000) {
  const [m, setM] = useState(Date.now);
  useEffect(() => {
    const f = () => setM(Date.now()), i = setInterval(f, pas);
    document.addEventListener("visibilitychange", f);
    return () => { clearInterval(i); document.removeEventListener("visibilitychange", f); };
  }, [pas]);
  return m;
}

export const NOTIFICATIONS = typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator;
export const autoriserNotifications = async () => NOTIFICATIONS && (await Notification.requestPermission()) === "granted";

const RAPPELS = "natinf-gav-rappels";
const lus = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(RAPPELS) ?? "{}"); } catch { return {}; } };

/** À chaque seuil franchi sans prolongation : une notification du téléphone, et une fenêtre si l'app est à l'écran. */
async function controler(ouvrir: (id: string) => void) {
  await relire();
  const deja = lus();
  for (const g of actives) {
    const r = rappelDu(g, deja[g.id]);
    if (!r) continue;
    const { reste, suite } = etatGav(g), titre = reste > 0 ? `Garde à vue : il reste ${enHeures(reste)}` : "Garde à vue : délai écoulé";
    const texte = `Personne ${g.rang}. ${suite ? "Aucune prolongation n'est renseignée pour la suite. Enregistrez la prolongation accordée ou actez la fin de la mesure." : "Aucune autre prolongation n'est prévue pour ce régime. Actez la fin de la mesure."}`;
    let vu = false;
    // Avec les alertes app fermée, la notification vient du serveur : ne pas la doubler
    if (NOTIFICATIONS && Notification.permission === "granted" && !pushAJour()) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) try { await reg.showNotification(titre, { body: texte, tag: `gav-${g.id}`, icon: "icon-192.png", badge: "icon-192.png", requireInteraction: true, renotify: true, data: { chemin: `#/gav/${g.id}` } } as NotificationOptions); vu = true; } catch { /* notifications coupées dans le système : la fenêtre prend le relais */ }
    }
    const libre = document.visibilityState === "visible" && !document.querySelector("dialog[open]");
    if (vu || libre) localStorage.setItem(RAPPELS, JSON.stringify({ ...Object.fromEntries(Object.entries(lus()).filter(([id]) => actives.some((x) => x.id === id))), [g.id]: r.cle }));
    if (libre && (await demander({ titre, texte, action: "Ouvrir la fiche", refus: "Plus tard" }))) { ouvrir(g.id); return; }
  }
}
export function veillerGav(ouvrir: (id: string) => void) {
  demarrer();
  let occupe = false;
  const f = () => { if (occupe) return; occupe = true; void controler(ouvrir).catch(() => undefined).finally(() => { occupe = false; }); };
  const i = setInterval(f, 30_000), d = setTimeout(f, 2500);
  document.addEventListener("visibilitychange", f);
  return () => { clearInterval(i); clearTimeout(d); document.removeEventListener("visibilitychange", f); };
}
