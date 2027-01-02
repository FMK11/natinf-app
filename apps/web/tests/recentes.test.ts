import assert from "node:assert/strict";
import { test } from "node:test";
import { marquer } from "../src/lib/nouveautes.ts";
import { avec, decoder, MAX_RECENTES } from "../src/lib/recentes.ts";

test("une fiche rouverte passe en tête sans doublon, la plus ancienne sort", () => {
  assert.deepEqual(avec([3, 2, 1], 1), [1, 3, 2]);
  const pleine = Array.from({ length: MAX_RECENTES }, (_, i) => i + 1);
  assert.deepEqual(avec(pleine, 99), [99, ...pleine.slice(0, -1)]);
});

test("un stockage abîmé ne casse pas l'accueil", () => {
  for (const x of [null, "", "{", "{}", "null", '"7"']) assert.deepEqual(decoder(x), []);
  assert.deepEqual(decoder('[7, 7, "8", -1, 1.5, null, 9]'), [7, 9]);
});

test("une nouveauté ouverte reste lue, sans grossir sans fin", () => {
  assert.deepEqual(marquer(["a"], ["b", "a"]), ["a", "b"]);
  const l = marquer(Array.from({ length: 80 }, (_, i) => `x${i}`), ["nouvelle"]);
  assert.equal(l.length, 80);
  assert.ok(l.includes("nouvelle"));
});
