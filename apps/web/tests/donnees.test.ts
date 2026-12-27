import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { parseRefs, shardOf } from "../src/lib/articles.ts";
import { CATEGORIES, codesSuivis } from "../src/data/contenus.ts";
import type { NatinfFile } from "../src/lib/types.ts";

const lire = (p: string) => JSON.parse(readFileSync(new URL(`../public/data/${p}`, import.meta.url), "utf8"));
const { rows } = lire("natinf.json") as NatinfFile;

test("chaque article est rattaché au code écrit après lui", () => {
  assert.deepEqual(parseRefs("ART.434-10 AL.1 C.PENAL. ART.L.231-1 C.ROUTE.").map((a) => a.key), ["C.PENAL:434-10", "C.ROUTE:L231-1"]);
  assert.deepEqual(parseRefs("ART.R.413-14 §I AL.1,§II C.ROUTE.").map((a) => a.key), ["C.ROUTE:R413-14"]);
  assert.deepEqual(parseRefs("ART.L.541-46 §I 4°, ART.L.541-3 C.ENVIR.").map((a) => a.key), ["C.ENVIR:L541-46", "C.ENVIR:L541-3"]);
});

test("la liste officielle est complète et lisible", () => {
  assert.ok(rows.length > 15000);
  assert.equal(new Set(rows.map((r) => r[0])).size, rows.length);
  assert.ok(rows.every((r) => r[3]));
  assert.ok(rows.filter((r) => r[1] === "autre").length < 100); // amendes civiles
  assert.ok(rows.every((r) => r[1] !== "contravention" || (r[2] >= 1 && r[2] <= 5) || /DOUANES|C\.D\.U/.test(r[4] + r[5])), "contravention sans classe hors douanes");
  assert.ok(!rows.some((r) => /\ufffd|‚|õ/.test(r.slice(3).join(""))), "encodage");
});

test("les catégories calculées ne sont pas vides", () => {
  for (const c of CATEGORIES) assert.ok(rows.filter((r) => c.test(r, parseRefs(r[4]))).length > 10, c.id);
});

test("les textes officiels sont au bon endroit", () => {
  for (const k of ["C.ROUTE:R413-14", "C.PENAL:131-13", "C.P.P:63", "C.PENAL:311-3"]) assert.ok(lire(`textes/${shardOf(k)}.json`)[k]?.texte.length > 50, k);
});

// Un code retiré par le ministère ne doit pas bloquer la publication : la veille le signale.
test("chaque code suivi est présent ou signalé par la veille", () => {
  const connus = new Set(rows.map((r) => r[0]));
  const alertes = new Set((lire("veille.json").alertes as { ref: string }[]).map((a) => a.ref));
  for (const n of codesSuivis().keys()) assert.ok(connus.has(n) || alertes.has(String(n)), String(n));
});
