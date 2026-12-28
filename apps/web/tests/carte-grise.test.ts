import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { GENRES_ANCIENS, CARROSSERIES, chercher, DEMARCHES, ENERGIES, GENRES, INFRACTIONS, MENTIONS, PLAN, PROVISOIRES, RUBRIQUES } from "../src/data/carte-grise.ts";
import { SOURCES } from "../src/data/outils.ts";
import type { NatinfFile, Texte } from "../src/lib/types.ts";

const racine = new URL("../public/data/", import.meta.url);
const { rows } = JSON.parse(readFileSync(new URL("natinf.json", racine), "utf8")) as NatinfFile;
const textes: Record<string, Texte> = Object.assign({}, ...readdirSync(new URL("textes/", racine)).map((f) => JSON.parse(readFileSync(new URL(`textes/${f}`, racine), "utf8"))));
const net = (s: string) => s.replace(/\s+/g, " ");
const texte = (cle: string) => { assert.ok(textes[cle]?.texte, cle); return net(textes[cle].texte); };

test("carte grise : chaque case, avec son libellé, est celle de l'annexe III, et aucune ne manque", () => {
  const annexe = texte("ARRETE-IMMAT:ANNEXEIII"), lignes = RUBRIQUES.flatMap((r) => r.lignes).filter(([c]) => !c.startsWith("Z"));
  const colle = annexe.replace(/\(([A-Z][^)]{0,8})\)/g, (_, c: string) => `(${c.replace(/ /g, "")})`);
  for (const [code, nom] of lignes) assert.ok(colle.includes(`(${code}) ${nom}`), code);
  const officiels = [...colle.matchAll(/\(([A-Y](?:\.\d(?:\.\d|\.a)?)?)\) /g)].map((m) => m[1]);
  assert.deepEqual([...new Set(officiels)].sort(), lignes.map(([c]) => c).sort());
  for (const m of MENTIONS) assert.ok(annexe.includes(m), m);
});

test("carte grise : genres, carrosseries et énergies sont ceux des annexes V et VI", () => {
  const v = texte("ARRETE-IMMAT:ANNEXEV"), vi = texte("ARRETE-IMMAT:ANNEXEVI");
  for (const [code, nom] of [...GENRES, ...CARROSSERIES]) { assert.ok(v.includes(nom), nom); assert.match(v, new RegExp(`(?<![A-Z-])${code}(?![A-Z0-9])`), code); }
  // Un genre suit son nom dans la colonne d'à côté. Le tracteur agricole a une seconde appellation, « à roues ».
  for (const [code, nom] of GENRES) assert.match(v, new RegExp(`${nom.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.?(?: \\(\\*\\)\\.?)?(?: \\(5\\))?\\.?[ |]+${code}(?![A-Z0-9])`), code);
  assert.match(v, /autres que ceux réceptionnés conformément au règlement \(UE\) n° 168\/2013.{0,900}≤ 25 kW et dont la puissance maximale nette CE\/ poids en ordre de marche ≤ 0,16 kW\/ kg.{0,20}MTT1/);
  const vieux = v.slice(v.indexOf("Genres et carrosseries anciennes"));
  for (const [ancien, actuels] of GENRES_ANCIENS) { assert.ok(vieux.includes(ancien), ancien); for (const a of actuels) assert.ok(GENRES.some(([c]) => c === a) && vieux.includes(a), a); }
  for (const [code, nom] of ENERGIES) assert.ok(vi.replace(/[ |]+/g, " ").includes(`${nom} ${code}`), code);
  const officiels = [...vi.matchAll(/\| ?([A-Z0-9]{2}) ?(?=\||$)/g)].map((m) => m[1]);
  assert.deepEqual(officiels.sort(), ENERGIES.map(([c]) => c).sort());
});

test("carte grise : délais écrits dans l'article cité, articles affichés sous l'outil", () => {
  const LETTRES: Record<string, RegExp> = { "5 jours": /cinq jours/, "15 jours": /quinze jours/, "1 mois": /un mois|le mois qui suit|dans le mois/, "4 mois": /quatre mois.*six mois/, "Année civile": /plusieurs véhicules sous le couvert d'un même numéro W garage/ };
  for (const d of [...PROVISOIRES, ...DEMARCHES]) { assert.match(texte(d.article), LETTRES[d.valeur], d.titre); assert.ok((SOURCES.carteGrise as readonly string[]).includes(d.article), d.article); }
  assert.match(texte("ARRETE-IMMAT:9"), /valable pour l'année civile/);
});

test("carte grise : infractions existantes, en ordre, et recherche tolérante", () => {
  for (const g of INFRACTIONS) { assert.deepEqual(g.codes, [...g.codes].sort((a, b) => a - b)); for (const n of g.codes) assert.ok(rows.some((r) => r[0] === n), String(n)); }
  for (const q of ["P3", "p.3", "P 3"]) assert.equal(chercher(q)[0].code, "P.3", q);
  assert.equal(chercher("z2")[0].code, "Z.1 à Z.4");
  assert.equal(chercher("go")[0].nom, "Gazole");
  assert.equal(chercher("vasp")[0].case, "Case J.1, genre");
  assert.ok(chercher("depannage").some((t) => t.code === "DEPANNAG"));
  assert.ok(chercher("places assises").some((t) => t.code === "S.1"));
  assert.deepEqual(chercher("xyzw"), []); assert.deepEqual(chercher(" . "), []);
});

test("carte grise : chaque case du schéma existe et n'y figure qu'une fois, sur 4 colonnes", () => {
  const connues = new Set(RUBRIQUES.flatMap((r) => r.lignes).map(([c]) => c)), cases = PLAN.flat().map(([c]) => c);
  for (const c of cases) assert.ok(connues.has(c), c);
  assert.equal(new Set(cases).size, cases.length);
  for (const l of PLAN) assert.equal(l.reduce((s, [, n]) => s + n, 0), 4, l[0][0]);
});
