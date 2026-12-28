import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseRefs, shardOf } from "../src/lib/articles.ts";
import { mesures } from "../src/lib/mesures.ts";
import { alinea, AVEC_TELEPHONE, codesDe, controles, forfaitaire, noteSure } from "../src/lib/route.ts";
import type { NatinfFile, Texte } from "../src/lib/types.ts";

/* Contrôles routiers relus dans les vrais textes : une loi qui change fait échouer le test, à dessein. */
const lire = <T>(p: string): T => JSON.parse(readFileSync(new URL(`../public/data/${p}`, import.meta.url), "utf8")) as T;
const rows = lire<NatinfFile>("natinf.json").rows;
const texte = (cle: string) => lire<Record<string, Texte>>(`textes/${shardOf(cle)}.json`)[cle]?.texte ?? "";
const fiche = (n: number) => { const r = rows.find((x) => x[0] === n)!; return { nature: r[1], classe: r[2], qualification: r[3], definition: r[4], repression: r[5] }; };
const lus = (n: number) => [...parseRefs(`${fiche(n).definition} ${fiche(n).repression}`).map((a) => a.key), "C.ROUTE:L232-3"].map((key) => ({ key, texte: texte(key) }));
const mot = (n: number, nom: string, annonce?: number) => controles(fiche(n), lus(n), annonce).find((c) => c.nom.startsWith(nom))?.mot;

test("rétention du permis : cas de l'article L. 224-1", () => {
  for (const n of [41, 50, 51, 1247, 21526, 21527, 22988, 23761, 23762, 25124, 32805, 40246]) assert.equal(mot(n, "Rétention"), "Obligatoire", String(n));
  for (const n of [23800, 210, 202, 11057, 217, 32818]) assert.equal(mot(n, "Rétention"), "Selon le cas", String(n));
  for (const n of [13322, 31060, 7536, 31063, 29130, 21541]) assert.equal(mot(n, "Rétention"), "Non prévue", String(n));
});

test("la liste du téléphone suit l'article R. 224-19-1", () => {
  const t = texte("C.ROUTE:R224-19-1");
  const cites = [...t.matchAll(/([LR])\. ?(\d+(?:-\d+)+)/g)].map((m) => m[1] + m[2]).filter((k) => !k.startsWith("L224-"));
  assert.deepEqual([...new Set(cites)].sort(), AVEC_TELEPHONE.flatMap(([, l]) => l).sort());
  for (const [nom, l] of AVEC_TELEPHONE) assert.ok(codesDe(rows, l).length, nom);
});

test("points lus dans l'article, rien d'inventé", () => {
  const attendu: Record<number, string> = { 23800: "3 points", 210: "4 points", 202: "6 points", 1247: "6 points", 23761: "6 points", 23762: "9 points", 40248: "6 points", 6093: "3 points", 6092: "Non relevés", 11301: "3 points", 11302: "2 points", 21527: "4 points", 25386: "1 point", 35273: "Selon l'excès", 11325: "3 points", 11326: "1 point", 5707: "6 points", 5708: "Non relevés", 7536: "Non relevés", 21541: "Aucun" };
  for (const [n, m] of Object.entries(attendu)) assert.equal(mot(Number(n), "Points"), m, n);
});

test("un nombre de points annoncé ailleurs ne passe que si l'article le contient", () => {
  assert.equal(mot(26813, "Points"), "Selon le cas");
  assert.equal(mot(26813, "Points", 3), "3 points");
  assert.equal(mot(26813, "Points", 6), "Selon le cas");
});

test("immobilisation, fourrière et homicide routier", () => {
  assert.equal(mot(23800, "Immobilisation"), "Non relevée");
  assert.equal(mot(35613, "Fourrière"), "Possible");
  for (const n of [1247, 23761, 7536, 21526, 41, 40246, 40248]) assert.equal(mot(n, "Fourrière"), "Avec accord", String(n));
  // Fondement exact de la fourrière : préfet pour les cas du L. 325-1-2 seulement
  const parQui = (n: number) => controles(fiche(n), lus(n)).find((c) => c.nom === "Fourrière")?.article;
  assert.deepEqual([1247, 51, 7536, 41, 29130].map(parQui), ["C.ROUTE:L325-1-2", "C.ROUTE:L325-1-2", "C.ROUTE:L325-1-2", "C.ROUTE:L325-1-1", "C.ROUTE:L325-1-1"]);
  for (const n of [23762, 29259]) assert.deepEqual([mot(n, "Fourrière"), mot(n, "Immobilisation")], ["De plein droit", "De plein droit"], String(n));
  for (const n of [224, 35940, 35942]) assert.equal(mot(n, "Points"), "6 points", String(n));
  assert.equal(mot(35940, "Permis après"), "Annulé");
  for (const n of [224, 35942]) assert.equal(mot(n, "Permis après"), undefined, String(n));
  assert.equal(mot(34810, "Rétention"), undefined);
  assert.deepEqual([224, 35942].map((n) => controles(fiche(n), lus(n)).find((c) => c.nom.startsWith("Rétention"))?.article), ["C.ROUTE:L224-1", "C.ROUTE:L232-4"]);
  assert.deepEqual(controles(fiche(7151), lus(7151)), []);
});

test("dépistages : imposés si la suspension du permis est encourue ou s'il y a un accident corporel", () => {
  for (const n of [23800, 210, 11301, 1247, 13322, 11325, 11326, 35942]) assert.equal(mot(n, "Dépistage d'alcool"), "Obligatoire", String(n));
  for (const n of [11302, 25386, 7536, 6094]) assert.equal(mot(n, "Dépistage d'alcool"), "Possible", String(n));
  assert.deepEqual([mot(23800, "Dépistage de st"), mot(35940, "Dépistage de st"), mot(22788, "Dépistage d'alcool")], ["Possible", "Obligatoire", undefined]);
});

test("amende forfaitaire et constat sans interception", () => {
  assert.equal(forfaitaire(fiche(7536), lus(7536))?.article, "C.ROUTE:L221-2");
  assert.equal(forfaitaire(fiche(1247), lus(1247)), undefined);
  const constat = (n: number) => mesures(fiche(n), undefined, { sansInterception: texte("C.ROUTE:R121-6") }).find((m) => m.nom.startsWith("Constat"))?.mot;
  assert.deepEqual([23800, 7587, 6093, 6092, 24088, 24090].map(constat), ["Possible", "Possible", "Possible", "À vérifier", "À vérifier", "Possible"]);
});

test("les notes ne contredisent pas la loi", () => {
  assert.equal(noteSure("Constituée même à l'arrêt.\nLe permis peut être retenu.\nAmende forfaitaire impossible :\n- en cas de tentative"), "Constituée même à l'arrêt.");
});

test("paragraphe d'un article", () => {
  const t = "I.-Premier :\n4° Quatre ;\n4° bis Quatre bis ;\nII.-Deux.";
  assert.deepEqual(["I", "4°", "4° bis", "II", "III"].map((n) => alinea(t, n)), ["Premier :", "Quatre ;", "Quatre bis ;", "Deux.", undefined]);
});
