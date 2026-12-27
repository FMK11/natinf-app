/**
 * Téléchargement en flux qui survit aux coupures : il attend le retour du réseau et reprend à l'octet où il s'est arrêté.
 * Abandonne après `patience` ms sans recevoir un seul octet ; le robot note alors la panne et réessaie chaque heure.
 */
export async function* telecharger(url: string, patience = Number(process.env.PATIENCE_MIN ?? 20) * 60_000, pause = 5_000): AsyncGenerator<Buffer> {
  let pos = 0, total = Infinity, dernierOctet = Date.now(), essais = 0;
  while (pos < total) {
    const stop = new AbortController();
    let garde = setTimeout(() => stop.abort(), 60_000);
    try {
      const res = await fetch(url, { signal: stop.signal, headers: { "Accept-Encoding": "identity", ...(pos ? { Range: `bytes=${pos}-` } : {}) } });
      if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) throw new Refus(`${url} : HTTP ${res.status}`);
      if (!res.body || res.status !== (pos ? 206 : 200)) throw new Error(`HTTP ${res.status}`);
      if (!pos) total = Number(res.headers.get("content-length")) || Infinity;
      for await (const c of res.body as unknown as AsyncIterable<Uint8Array>) {
        clearTimeout(garde);
        pos += c.length; essais = 0;
        yield Buffer.from(c);
        dernierOctet = Date.now();
        garde = setTimeout(() => stop.abort(), 60_000);
      }
      if (total === Infinity) return;
      if (pos < total) throw new Error("connexion coupée");
    } catch (e) {
      if (e instanceof Refus || Date.now() - dernierOctet > patience) throw e;
      const attente = Math.min(pause * 2 ** essais++, 60_000);
      console.warn(`Coupure à ${(pos / 1e6).toFixed(1)} Mo (${(e as Error).message}), nouvel essai dans ${Math.round(attente / 1000)} s`);
      await new Promise((r) => setTimeout(r, attente));
    } finally { clearTimeout(garde); }
  }
}
class Refus extends Error {}

export async function telechargerTout(url: string): Promise<Buffer> {
  const parts: Buffer[] = [];
  for await (const c of telecharger(url)) parts.push(c);
  return Buffer.concat(parts);
}
