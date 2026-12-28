const APP = "natinf-app-__VERSION__";
const DATA = "natinf-data";
const FILES = [/*__FILES__*/];
// Les scripts sont demandés avec un en-tête Origin : si le serveur répond « Vary: Origin », la copie locale serait ignorée hors ligne.
const SANS_VARY = { ignoreVary: true };

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(APP)
      .then((c) => c.addAll(["./", "manifest.webmanifest", ...FILES].map((f) => new Request(f, { cache: "reload" })))),
  );
});

// La nouvelle version attend l'accord de l'utilisateur, voir src/lib/maj.ts.
self.addEventListener("message", (e) => {
  if (e.data?.type === "activer") self.skipWaiting();
  else if (e.data?.type === "contient") e.ports[0].postMessage(FILES.includes(`assets/${e.data.script}`));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("natinf-app-") && k !== APP).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** Réseau d'abord ; au bout de 4 s de réseau faible, la copie locale prend le relais. */
async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req, SANS_VARY);
  const net = fetch(req).then(async (res) => {
    if (res.ok) await cache.put(req, res.clone());
    return res;
  });
  if (!hit) return net;
  const late = new Promise((ok) => setTimeout(() => ok(hit), 4000));
  return Promise.race([net.then((r) => (r.ok ? r : hit)).catch(() => hit), late]);
}

/** Fichier volumineux dont l'adresse contient la version : réseau seulement si la version est nouvelle. */
async function versioned(req) {
  const cache = await caches.open(DATA);
  const hit = await cache.match(req, SANS_VARY);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok) {
      const old = await cache.keys(req, { ignoreSearch: true });
      await cache.put(req, res.clone());
      await Promise.all(old.map((k) => cache.delete(k)));
    }
    return res;
  } catch (err) {
    const old = await cache.match(req, { ignoreSearch: true, ...SANS_VARY });
    if (old) return old;
    throw err;
  }
}

/** Fichier de l'app non préchargé (IA) : gardé dès sa première lecture, pour marcher ensuite hors ligne. */
async function auPassage(req) {
  const res = await fetch(req);
  if (res.ok && new URL(req.url).pathname.includes("/assets/")) await (await caches.open(APP)).put(req, res.clone());
  return res;
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (request.mode === "navigate") e.respondWith(caches.open(APP).then((c) => c.match("./", SANS_VARY)).then((hit) => hit ?? fetch(request))); // page et scripts toujours de la même version
  else if (/\/data\/(natinf\.json|vecteurs\.bin)$/.test(url.pathname)) e.respondWith(versioned(request));
  else if (url.pathname.includes("/data/")) e.respondWith(networkFirst(request, DATA));
  else e.respondWith(caches.match(request, SANS_VARY).then((hit) => hit ?? auPassage(request)));
});

/**
 * Alerte de garde à vue, app fermée. Le signal reçu est vide : le texte vient de la copie locale écrite par src/lib/push.ts.
 * Une notification est toujours affichée, sinon le navigateur retire l'autorisation.
 */
self.addEventListener("push", (e) => {
  e.waitUntil((async () => {
    const lu = await caches.open("natinf-rappels").then((c) => c.match("gav")).then((r) => r?.json()).catch(() => null);
    const maintenant = Date.now(), commun = { icon: "icon-192.png", badge: "icon-192.png", requireInteraction: true };
    const visible = (await self.clients.matchAll({ type: "window" })).some((c) => c.visibilityState === "visible");
    // 60 secondes de marge : le signal peut arriver un peu avant l'heure
    const proches = (lu?.mesures ?? []).filter((g) => g.fin - maintenant <= 181 * 60000);
    if (lu?.essai && Math.abs(maintenant - lu.essai) < 10 * 60000) await self.registration.showNotification("Essai réussi", { ...commun, body: "Les alertes de garde à vue arrivent bien, même app fermée.", tag: "gav-essai", data: { chemin: "#/gav" } });
    else if (!proches.length) await self.registration.showNotification("Garde à vue : vérifiez l'échéance", { ...commun, body: "Ouvrez NAT-INF pour voir le temps restant.", tag: "gav", data: { chemin: "#/gav" } });
    for (const g of proches) {
      const m = Math.round((g.fin - maintenant) / 60000), reste = `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
      await self.registration.showNotification(m > 0 ? `Garde à vue : il reste ${reste}` : "Garde à vue : délai écoulé", {
        ...commun, tag: `gav-${g.id}`, renotify: !visible, silent: visible, data: { chemin: `#/gav/${g.id}` },
        body: `Personne ${g.rang}. ${g.suite ? "Enregistrez la prolongation accordée ou actez la fin de la mesure." : "Aucune autre prolongation n'est prévue pour ce régime. Actez la fin de la mesure."}`,
      });
    }
  })());
});

// Rappel de garde à vue : ouvre la fiche dans l'app déjà ouverte, sinon lance l'app.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const cible = new URL(e.notification.data?.chemin ?? "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (l) => {
    if (!l[0]) return self.clients.openWindow(cible);
    await l[0].focus();
    return l[0].navigate(cible).catch(() => self.clients.openWindow(cible));
  }));
});
