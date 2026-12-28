import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { chercherPermis, CODES_PERMIS, INFRACTIONS_PERMIS, LETTRES_PERMIS, NON_RESPECT, NOTES_PERMIS, VALIDITE } from "../src/data/mentions-permis.ts";
import { SOURCES } from "../src/data/outils.ts";
import type { NatinfFile, Texte } from "../src/lib/types.ts";

const racine = new URL("../public/data/", import.meta.url);
const { rows } = JSON.parse(readFileSync(new URL("natinf.json", racine), "utf8")) as NatinfFile;
const textes: Record<string, Texte> = Object.assign({}, ...readdirSync(new URL("textes/", racine)).map((f) => JSON.parse(readFileSync(new URL(`textes/${f}`, racine), "utf8"))));
const texte = (cle: string) => { assert.ok(textes[cle]?.texte, cle); return textes[cle].texte; };
const lignes = CODES_PERMIS.flatMap((r) => r.lignes);

test("permis : chaque code, avec son libellé, est celui de l'annexe I, et aucun ne manque", () => {
  const annexe = texte("ARRETE-PERMIS:ANNEXEI").split("\n").map((l) => l.replace(/\(\*\) |\[\.\.\.\] /g, "").replace(/\s+/g, " ").trim());
  const officiels = annexe.flatMap((l) => { const m = /^(\d{2,3}(?:\.\d\d)?)\.? (.+)$/.exec(l); return m ? [[m[1], m[2]]] : []; });
  assert.ok(officiels.length > 100);
  assert.deepEqual(lignes, officiels);
  assert.deepEqual(LETTRES_PERMIS, annexe.flatMap((l) => { const m = /^([a-g]) (\S+)$/.exec(l); return m ? [[m[1], m[2]]] : []; }));
});

test("permis : valeurs écrites dans l'article cité, articles affichés sous l'outil", () => {
  const MOTS: Record<string, RegExp> = {
    "4e classe": /sans respecter les conditions de validité ou les restrictions d'usage du permis de conduire est puni de l'amende prévue pour les contraventions de la quatrième classe/,
    "3 points": /de plein droit à la réduction de trois points/, Possible: /L'immobilisation du véhicule peut être prescrite/, "3 ans": /suspension, pour une durée de trois ans au plus/,
    "15 ans": /A1, A2, A, B, B1 et BE du permis de conduire ont une durée de validité de quinze ans/, "5 ans": /C, CE, C1, C1E, D, DE, D1 et D1E ont une durée de validité de cinq ans/,
    "2033": /avant le 19 janvier 2013 demeurent valables.*au plus tard jusqu'au 19 janvier 2033/, "4 mois": /tient lieu de permis de conduire sur le territoire national.*quatre mois à dater du jour de l'examen/, "5 jours": /cinq jours/,
  };
  for (const d of [...NON_RESPECT, ...VALIDITE]) { assert.match(texte(d.article), MOTS[d.valeur], d.titre); assert.ok((SOURCES.mentionsPermis as readonly string[]).includes(d.article), d.article); }
  for (const c of Object.keys(NOTES_PERMIS)) assert.match(lignes.find((l) => l[0] === c)![1], /R\. 413-5/);
  assert.match(texte("C.ROUTE:R413-5"), /110 km.*100 km.*80 km/s);
});

test("permis : infractions existantes, en ordre, et lecture des codes comme sur le titre", () => {
  for (const g of INFRACTIONS_PERMIS) { assert.deepEqual(g.codes, [...g.codes].sort((a, b) => a - b)); for (const n of g.codes) assert.ok(rows.some((r) => r[0] === n), String(n)); }
  const codes = (q: string) => chercherPermis(q).map((t) => t.code);
  assert.deepEqual(codes("78"), ["78"]);
  assert.deepEqual(codes("1.06"), ["01.06"]);
  assert.deepEqual(codes("01.06, 20.06a 78."), ["01.06", "20.06", "a", "78"]);
  assert.deepEqual(codes("20.07 (300 N)"), ["20.07"]);
  assert.equal(codes("79")[0], "79"); assert.equal(codes("79").length, 7);
  assert.ok(codes("automatique").includes("78"));
  assert.ok(codes("éthylotest").includes("69") && codes("ethylotest").includes("100"));
  assert.deepEqual(codes("55"), []); assert.deepEqual(codes(" . "), []); assert.deepEqual(codes(""), []);
});
