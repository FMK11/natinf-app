import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { telecharger } from "../scripts/telecharger.ts";

const corps = randomBytes(600_000);
const lire = async (g: AsyncGenerator<Buffer>) => { const p: Buffer[] = []; for await (const c of g) p.push(c); return Buffer.concat(p); };
const ouvrir = (s: Server, port = 0) => new Promise<number>((ok) => s.listen(port, "127.0.0.1", () => ok((s.address() as { port: number }).port)));

test("coupures puis panne totale : le fichier reçu est identique à l'original", async () => {
  let n = 0;
  const demandes: (string | undefined)[] = [];
  const serveur = () => createServer((q, r) => {
    demandes.push(q.headers.range);
    const de = Number(/bytes=(\d+)-/.exec(q.headers.range ?? "")?.[1] ?? 0);
    n++;
    if (n === 3) { r.writeHead(503).end(); return; }
    r.writeHead(de ? 206 : 200, { "content-length": corps.length - de });
    if (n <= 2) r.write(corps.subarray(de, de + 150_000), () => setTimeout(() => r.destroy(), 30));
    else r.end(corps.subarray(de));
  });
  const a = serveur(), port = await ouvrir(a);
  const recu = lire(telecharger(`http://127.0.0.1:${port}/x`, 20_000, 100));
  while (n < 2) await new Promise((r) => setTimeout(r, 10));
  await new Promise((r) => setTimeout(r, 60));
  a.closeAllConnections(); await new Promise((r) => a.close(r)); // réseau coupé
  await new Promise((r) => setTimeout(r, 500));
  const b = serveur(); await ouvrir(b, port); // réseau revenu
  assert.ok((await recu).equals(corps));
  assert.ok(demandes.slice(1).some((d) => d && d !== "bytes=0-"), "reprise par Range");
  b.close();
});

test("abandonne après la patience prévue, sans boucle infinie", async () => {
  const s = createServer(), port = await ouvrir(s);
  await new Promise((r) => s.close(r));
  await assert.rejects(lire(telecharger(`http://127.0.0.1:${port}/x`, 300, 50)));
});

test("un fichier absent échoue tout de suite", async () => {
  const s = createServer((_, r) => r.writeHead(404).end()), port = await ouvrir(s), t = Date.now();
  await assert.rejects(lire(telecharger(`http://127.0.0.1:${port}/x`, 20_000)), /404/);
  assert.ok(Date.now() - t < 2_000);
  s.close();
});
