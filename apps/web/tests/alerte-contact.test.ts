import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const script = fileURLToPath(new URL("../scripts/alerte-contact.mjs", import.meta.url));

test("alerte de contact : un ticket, un rappel, pas de doublon, fermeture", async () => {
  let etat: { dernier: number; total: number } | null = null;
  const tickets: { number: number; title: string; body: string; state: string; user: { login: string }; assignees?: string[] }[] =
    [{ number: 99, title: "Nouveau message de contact", body: "<!-- dernier:500 -->", state: "open", user: { login: "inconnu" } }];
  const actions: string[] = [];
  const s = createServer((q, r) => {
    let b = ""; q.on("data", (c) => (b += c)); q.on("end", () => {
      const d = b ? JSON.parse(b) : {}, json = (x: unknown, c = 200) => { r.writeHead(c, { "content-type": "application/json" }); r.end(JSON.stringify(x)); };
      if (q.url!.includes("/rpc/")) return etat ? json(etat) : json({}, 404);
      if (q.method === "GET") return json(tickets);
      actions.push(`${q.method} ${q.url!.split("/issues")[1]}`);
      assert.doesNotMatch(b, /exemple\.test/);
      if (q.method === "POST" && q.url!.endsWith("/issues")) tickets.unshift({ number: 1, state: "open", user: { login: "github-actions[bot]" }, ...d });
      if (q.method === "PATCH") Object.assign(tickets.find((t) => t.number === 1)!, d);
      json({});
    });
  });
  const port = await new Promise<number>((ok) => s.listen(0, "127.0.0.1", () => ok((s.address() as { port: number }).port)));
  const u = `http://127.0.0.1:${port}`;
  const lancer = async () => {
    actions.length = 0;
    await promisify(execFile)(process.execPath, [script], { env: { ...process.env, SUPABASE_URL: u, SUPABASE_ANON_KEY: "x", GITHUB_TOKEN: "x", GITHUB_REPOSITORY: "FMK11/natinf-app", GITHUB_API_URL: u } });
    return actions.join(", ");
  };
  try {
    assert.equal(await lancer(), "", "contact.sql absent");
    etat = { dernier: 0, total: 0 }; assert.equal(await lancer(), "");
    etat = { dernier: 1, total: 1 }; assert.equal(await lancer(), "POST ");
    assert.deepEqual(tickets[0].assignees, ["FMK11"]);
    assert.equal(await lancer(), "", "pas de doublon");
    etat = { dernier: 3, total: 3 }; assert.equal(await lancer(), "POST /1/comments, PATCH /1");
    etat = { dernier: 0, total: 0 }; assert.equal(await lancer(), "PATCH /1");
    assert.equal(tickets[0].state, "closed");
    etat = { dernier: 4, total: 1 }; assert.equal(await lancer(), "POST ", "nouveau ticket après fermeture");
  } finally { s.close(); }
});
