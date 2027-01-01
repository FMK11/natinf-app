import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { shardOf, SHARDS } from "../src/lib/articles.ts";
import { parInfraction, trier } from "../src/lib/suivis.ts";
import type { Ancien, Texte } from "../src/lib/types.ts";

const url = (p: string) => new URL(`../public/data/${p}`, import.meta.url);
const base = { get: (n: number) => ({ 1247: { definition: "ART.L.234-1 §I C.ROUTE.", repression: "ART.L.234-1 §I, ART.L.234-2 C.ROUTE." } })[n] };
const suivi = { ou: ["Mes favoris"], admin: false };

test("une liste est prévenue des codes modifiés, retirés et des articles changés, une fois par article", () => {
  const a = trier(new Map([[1247, suivi], [9, suivi]]), base, { publieLe: "2026-10-20", changes: [{ n: 9, type: "suppression" }, { n: 1247, type: "modification", champs: ["répression"] }, { n: 5, type: "suppression" }, { n: 1247, type: "ajout" }] }, { "C.ROUTE:L234-1": "2026-11-01", "C.ROUTE:L234-2": "2027-03-01", "C.PENAL:1": "2026-12-01" }, "2026-12-28");
  assert.deepEqual(a.map((x) => [x.n, x.type]), [[9, "suppression"], [1247, "modification"], [1247, "article"], [1247, "article"]]);
  assert.match(a[2].quoi, /depuis le 1er novembre 2026/);
  assert.match(a[3].quoi, /prévue le/);
  assert.equal(new Set(a.map((x) => x.cle)).size, 4);
  const g = parInfraction(a);
  assert.deepEqual(g.map((x) => [x.n, x.quoi.length]), [[9, 1], [1247, 3]]);
});

test("les anciennes versions se suivent sans recouvrir la version actuelle", { skip: !existsSync(url("textes-anciens/0.json")) }, () => {
  let total = 0;
  for (let i = 0; i < SHARDS; i++) {
    const passes = JSON.parse(readFileSync(url(`textes-anciens/${i}.json`), "utf8")) as Record<string, Ancien[]>, actuels = JSON.parse(readFileSync(url(`textes/${i}.json`), "utf8")) as Record<string, Texte>;
    for (const [k, v] of Object.entries(passes)) {
      assert.equal(shardOf(k), i);
      for (const [j, a] of v.entries()) {
        total++;
        assert.ok(a.debut < a.fin && a.texte && a.id, k);
        if (j) assert.ok(a.debut <= v[j - 1].debut, k);
        if (actuels[k]) assert.notEqual(a.id, actuels[k].id, k);
      }
    }
  }
  assert.ok(total > 2000, `${total} versions`);
});
