import assert from "node:assert/strict";
import { test } from "node:test";
import { parTitre } from "../src/lib/palette.ts";
import { agrandir, borner, ENTIERE, MAX } from "../src/lib/zoom.ts";

const cadre = { L: 400, H: 600, l: 400, h: 300 };

test("palette : mots en début de mot, sans accent, le titre exact devant", () => {
  const l = ["Droits en garde à vue", "Garde à vue", "Statistiques", "Permis de conduire"], c = (q: string) => parTitre(l, (x) => x, q, 3);
  assert.deepEqual(c("garde a vue"), ["Garde à vue", "Droits en garde à vue"]);
  assert.deepEqual(c("vue gar"), ["Droits en garde à vue", "Garde à vue"]);
  assert.deepEqual(c("duire"), []);
  assert.deepEqual(c("g"), []);
  assert.deepEqual(c("?!"), []);
});

test("zoom : le point touché ne bouge pas, l'image reste dans le cadre", () => {
  const v = agrandir(ENTIERE, 2, 100, 50);
  assert.deepEqual(v, { s: 2, x: -100, y: -50 });
  assert.equal((100 - v.x) / v.s, 100); // même point de l'image sous le doigt
  assert.deepEqual(borner({ s: 2, x: 900, y: 40 }, cadre), { s: 2, x: 200, y: 0 }); // 600 de haut : rien à faire défiler
  assert.equal(borner({ s: 9, x: 0, y: 0 }, cadre).s, MAX);
  assert.deepEqual(borner({ s: 0.2, x: 30, y: 30 }, cadre), { s: 1, x: 0, y: 0 });
});
