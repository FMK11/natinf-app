// Fonction Supabase « rappeler » : alertes de garde à vue, app fermée. À déployer avec « Verify JWT » désactivé, après rappels.sql.
// GET : clé publique, demandée par l'app à l'activation. POST : envoi des alertes arrivées à échéance, appelé chaque minute par la base.
// Le signal envoyé est vide : le téléphone écrit lui-même le texte de l'alerte. Appeler cette fonction n'avance ni ne révèle rien.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type" };
const rendre = (status: number, corps: unknown) => new Response(JSON.stringify(corps), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const URL_ = Deno.env.get("SUPABASE_URL")!, SECRET = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const EC = { name: "ECDSA", namedCurve: "P-256" };

async function base(chemin: string, corps?: unknown, entetes = {}) {
  const r = await fetch(`${URL_}/rest/v1/${chemin}`, { method: corps ? "POST" : "GET", headers: { apikey: SECRET, Authorization: `Bearer ${SECRET}`, "Content-Type": "application/json", ...entetes }, body: corps ? JSON.stringify(corps) : undefined });
  if (!r.ok) throw new Error(`Base ${r.status} ${(await r.text()).slice(0, 200)}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
const b64 = (x: Uint8Array | string) => btoa(typeof x === "string" ? x : String.fromCharCode(...x)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

interface Cle { publique: string; privee: JsonWebKey }
async function cle(): Promise<Cle> {
  const lire = async () => (await base("rappels_cle?select=publique,privee"))[0] as Cle | undefined;
  const deja = await lire();
  if (deja) return deja;
  const k = await crypto.subtle.generateKey(EC, true, ["sign", "verify"]) as CryptoKeyPair;
  const publique = b64(new Uint8Array(await crypto.subtle.exportKey("raw", k.publicKey)));
  // Deux premiers appels en même temps : la première clé enregistrée gagne
  await base("rappels_cle", { publique, privee: await crypto.subtle.exportKey("jwk", k.privateKey), url: URL_ }, { Prefer: "resolution=ignore-duplicates" });
  return (await lire())!;
}

async function envoyer(adresse: string, c: Cle, signer: CryptoKey) {
  const corps = `${b64(JSON.stringify({ typ: "JWT", alg: "ES256" }))}.${b64(JSON.stringify({ aud: new URL(adresse).origin, exp: Math.floor(Date.now() / 1000) + 6 * 3600, sub: "https://fmk11.github.io/natinf-app/" }))}`;
  const signature = b64(new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, signer, new TextEncoder().encode(corps))));
  const r = await fetch(adresse, { method: "POST", redirect: "manual", signal: AbortSignal.timeout(10_000), headers: { TTL: "3600", Urgency: "high", Authorization: `vapid t=${corps}.${signature}, k=${c.publique}` } });
  await r.body?.cancel();
  return r.status;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const c = await cle();
    if (req.method === "GET") return rendre(200, { cle: c.publique });
    const dus = await base("rpc/prendre_rappels", {}) as { id: number; adresse: string }[];
    if (!dus.length) return rendre(200, { ok: true });
    const signer = await crypto.subtle.importKey("jwk", c.privee, EC, false, ["sign"]);
    const envoyes: number[] = [], mortes = new Set<string>();
    // Deux alertes en retard pour un même appareil : un seul signal suffit
    const parAdresse = new Map<string, number[]>();
    for (const d of dus) parAdresse.set(d.adresse, [...(parAdresse.get(d.adresse) ?? []), d.id]);
    await Promise.all([...parAdresse].map(async ([adresse, ids]) => {
      const s = await envoyer(adresse, c, signer).catch(() => 0);
      if (s >= 200 && s < 300) envoyes.push(...ids);
      else if (s === 404 || s === 410) mortes.add(adresse); // app désinstallée ou autorisation retirée
      else console.error(`Envoi refusé : ${s} ${new URL(adresse).host}`);
    }));
    await base("rpc/finir_rappels", { p_envoyes: envoyes, p_mortes: [...mortes] });
    return rendre(200, { ok: true });
  } catch (e) {
    console.error((e as Error).message);
    return rendre(500, { erreur: "Alertes indisponibles" });
  }
});
