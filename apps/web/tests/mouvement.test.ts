import assert from "node:assert/strict";
import { test } from "node:test";
import { doitFermer } from "../src/lib/mouvement.ts";

test("un panneau tiré se ferme sur la distance ou l'élan, jamais vers le haut", () => {
  assert.equal(doitFermer(200, 0, 600), true);
  assert.equal(doitFermer(40, 0.9, 600), true);
  assert.equal(doitFermer(40, 0.1, 600), false);
  assert.equal(doitFermer(300, -0.8, 600), false); // ramené vers le haut au dernier moment
  assert.equal(doitFermer(-50, 0.9, 600), false);
});
