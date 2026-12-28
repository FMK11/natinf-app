import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { MEMENTOS } from "../src/data/contenus.ts";
import { GROUPES, REGLES, SOURCES_POINTS, grouper } from "../src/data/points.ts";
import { parseRefs } from "../src/lib/articles.ts";
import { controles } from "../src/lib/route.ts";
import type { NatinfFile, Texte } from "../src/lib/types.ts";

const racine = new URL("../public/data/", import.meta.url);
const { rows } = JSON.parse(readFileSync(new URL("natinf.json", racine), "utf8")) as NatinfFile;
const textes: Record<string, Texte> = Object.assign({}, ...readdirSync(new URL("textes/", racine)).map((f) => JSON.parse(readFileSync(new URL(`textes/${f}`, racine), "utf8"))));

const points = new Map(rows.map((r) => {
  const cites = [...parseRefs(`${r[4]} ${r[5]}`).map((a) => a.key), "C.ROUTE:L232-3"].map((key) => ({ key, texte: textes[key]?.texte ?? "" }));
  return [r[0], controles({ nature: r[1], classe: r[2], qualification: r[3], definition: r[4], repression: r[5] }, cites).find((c) => c.nom === "Points")];
}));
const codes = (id: string) => GROUPES[id].flatMap((g) => g.natinfs);
const tri = (l: number[]) => [...l].sort((a, b) => a - b);

test("mémentos 6 points : toutes les fiches à 6 ou 9 points, et seulement elles", () => {
  const attendus = [...points].filter(([, p]) => p?.mot === "6 points" || p?.mot === "9 points");
  const accident = (p: (typeof attendus)[number][1]) => p?.article === "C.ROUTE:L232-3";
  assert.deepEqual(tri(codes("six-points")), tri(attendus.filter(([, p]) => !accident(p)).map(([n]) => n)));
  assert.deepEqual(tri(codes("six-points-accidents")), tri(attendus.filter(([, p]) => accident(p)).map(([n]) => n)));
});

test("9 points : stupéfiants et alcool ensemble, rien d'autre", () => {
  assert.deepEqual([...points].filter(([, p]) => p?.mot === "9 points").map(([n]) => n), GROUPES["six-points"][0].natinfs);
  assert.equal(points.get(40248)?.mot, "6 points");
});

test("points : la phrase de l'article vise bien l'infraction", () => {
  for (const n of [2273, 6245, 6247, 20504, 25818, 32935, 34800, 34806, 34808]) assert.equal(points.get(n)?.mot, "6 points", `${n}`);
  for (const n of [5708, 20505, 29130, 31061, 21540, 34801, 34804, 34807]) assert.notEqual(points.get(n)?.mot, "6 points", `${n}`);
});

test("mémentos 6 points : citations exactes, taille acceptée par la base, fichier SQL identique", () => {
  const plat = (s: string) => s.replace(/\s+/g, " ");
  for (const r of Object.values(REGLES).flat()) assert.ok(plat(textes[r.article].texte).includes(r.citation), r.titre);
  for (const k of SOURCES_POINTS) assert.ok(textes[k], k);
  const sql = readFileSync(new URL("../../../supabase/mementos.sql", import.meta.url), "utf8");
  for (const id of Object.keys(GROUPES)) {
    const m = MEMENTOS.find((x) => x.id === id)!, l = codes(id);
    assert.deepEqual(m.natinfs, l);
    assert.ok(l.length <= 80 && new Set(l).size === l.length && m.title.length <= 60 && m.subtitle.length <= 120);
    assert.ok(sql.includes(`('${id}', '${m.title.replace(/'/g, "''")}', '${m.subtitle.replace(/'/g, "''")}', array[${l}]`), id);
  }
  assert.deepEqual(grouper("six-points", [202, 7151])?.map((g) => g.titre), ["Vitesse, piétons et tunnel", "Autres"]);
});
