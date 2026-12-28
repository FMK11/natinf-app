import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { MEMENTOS } from "../src/data/contenus.ts";
import { ajouts, rubrique, GROUPES, REGLES, SUITES, grouper, reglesAu, sources } from "../src/data/regles.ts";
import { PREPARES } from "../src/data/outils.ts";
import { parseRefs } from "../src/lib/articles.ts";
import { controles, forfaitaire } from "../src/lib/route.ts";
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

const citent = (re: RegExp, champ: "definition" | "tout" = "tout") => rows.filter((r) => re.test(champ === "tout" ? `${r[4]} ${r[5]}` : r[4])).map((r) => r[0]);

test("gaz hilarant, inter-files, rodéos et contrôle technique : aucun code de la liste n'est oublié", () => {
  const regle = (jour: string) => reglesAu("gaz-hilarant", jour)!.filter((r) => r.article === "C.SANTE.PUB:L3611-3").map((r) => r.titre);
  assert.equal(regle("2027-01-31").length, 1);
  assert.equal(regle("2027-02-01").length, 1);
  assert.notDeepEqual(regle("2027-01-31"), regle("2027-02-01"));
  const contient = (id: string, l: number[]) => { assert.ok(l.length); assert.deepEqual(l.filter((n) => !codes(id).includes(n)), [], id); };
  contient("gaz-hilarant", citent(/L\.3611-\d|L\.333-4 C\.S\.I/));
  contient("gaz-hilarant", rows.filter((r) => /PROTOXYDE D'AZOTE/.test(r[3])).map((r) => r[0]));
  contient("inter-files", rows.filter((r) => /INTER-FILES/.test(r[3])).map((r) => r[0]));
  contient("conduite-acrobatique", citent(/R\.412-6-4|L\.236-[123]\b(?!.*C\.RURAL)/));
  contient("deux-roues", citent(/R\.323-27 C\.ROUTE|R\.431-1(?:-2)? C\.ROUTE|R\.431-1(?:-2)? AL\.1 C\.ROUTE/));
  // Substances psychoactives au volant (L. 237-1, I, 3°) : la règle affichée dit qu'aucun code n'existe
  assert.deepEqual(citent(/L\.237-1 §I[^C]*3°[^C]*C\.ROUTE/), []);
});

const fiche = (n: number) => { const r = rows.find((x) => x[0] === n)!; return { d: { nature: r[1], classe: r[2], qualification: r[3], definition: r[4], repression: r[5] }, t: parseRefs(`${r[4]} ${r[5]}`).map((a) => ({ key: a.key, texte: textes[a.key]?.texte ?? "" })) }; };
const mot = (n: number, nom: string) => controles(fiche(n).d, fiche(n).t).find((c) => c.nom === nom)?.mot;
const afd = (n: number) => forfaitaire(fiche(n).d, fiche(n).t)?.mot;

test("fiches citées : points, immobilisation et amende forfaitaire selon l'article", () => {
  for (const n of [35714, 35715, 6096, 23082, 12931, 12932]) assert.equal(mot(n, "Points"), "3 points", `${n}`);
  assert.equal(mot(35564, "Points"), "2 points");
  for (const n of [12931, 12932, 31897]) assert.equal(mot(n, "Immobilisation"), "Possible", `${n}`);
  for (const n of [22921, 32129]) assert.notEqual(mot(n, "Immobilisation"), "Possible", `${n}`);
  assert.equal(mot(20753, "Immobilisation"), "Obligatoire");
  for (const n of [40239, 40237, 34027, 32805, 180, 22661]) assert.equal(afd(n), "Possible", `${n}`);
  for (const n of [40240, 40241, 26398, 22670]) assert.equal(afd(n), "Non", `${n}`);
  for (const n of [32806, 32816]) assert.equal(afd(n), "Selon le cas", `${n}`);
});

test("mémentos : citations exactes, taille acceptée par la base, fichier SQL identique", () => {
  const plat = (s: string) => s.replace(/\s+/g, " ").replace(/km\/ h/g, "km/h");
  // Une règle datée se compare à la version de l'article qu'elle cite
  for (const r of Object.values(REGLES).flat()) if ((!r.des || textes[r.article].debut >= r.des) && (!r.avant || textes[r.article].debut < r.avant)) assert.ok(plat(textes[r.article].texte).includes(r.citation), r.titre);
  for (const id of Object.keys(REGLES)) for (const k of sources(id)) assert.ok(textes[k], k);
  for (const { to } of Object.values(SUITES).flat()) assert.ok(!to.startsWith("/mementos/") || MEMENTOS.some((m) => `/mementos/${m.id}` === to), to);
  const sql = readFileSync(new URL("../../../supabase/mementos.sql", import.meta.url), "utf8");
  for (const id of Object.keys(GROUPES)) {
    const m = MEMENTOS.find((x) => x.id === id)!, l = codes(id);
    assert.deepEqual(m.natinfs, l);
    assert.ok(l.length <= 80 && new Set(l).size === l.length && m.title.length <= 60 && m.subtitle.length <= 120);
    assert.ok(sql.includes(`('${id}', '${m.title.replace(/'/g, "''")}', '${m.subtitle.replace(/'/g, "''")}', array[${l}]`), id);
  }
  for (const m of MEMENTOS) for (const g of grouper(m.id, m.natinfs) ?? []) assert.deepEqual(g.natinfs, tri(g.natinfs), g.titre);
  assert.deepEqual(grouper("six-points", [202, 7151])?.map((g) => g.titre), ["Vitesse, piétons et tunnel", "Autres"]);
});

test("nouveaux codes : rangés seuls à partir du jour où la règle s'applique, jamais avant", () => {
  const base = rows.filter((r) => r[0] !== 31092), gaz = codes("gaz-hilarant");
  const neufs = [
    [90001, "delit", 0, "DETENTION DE PROTOXYDE D'AZOTE PAR UNE PERSONNE NON AUTORISEE", "ART.L.3611-2 C.SANTE.PUB.", ""],
    [90002, "delit", 0, "IMPORTATION DE PROTOXYDE D'AZOTE SANS AUTORISATION", "ART.L.3611-2 C.SANTE.PUB.", ""],
    [90003, "contravention", 4, "ARRET TRES GENANT D'UN VEHICULE MOTORISE EN AMONT D'UN PASSAGE PIETON", "ART.R.417-11 §I 8° C) C.ROUTE.", ""],
  ] as unknown as typeof rows;
  assert.deepEqual(ajouts("gaz-hilarant", gaz, [...base, ...neufs], "2027-01-31"), []);
  const n = ajouts("gaz-hilarant", gaz, [...base, ...neufs], "2027-02-01");
  assert.deepEqual(n, [{ n: 90001, groupe: "Usage, détention et transport" }, { n: 90002, groupe: "Vente et offre" }]);
  assert.ok(grouper("gaz-hilarant", gaz, n)!.find((g) => g.titre === "Vente et offre")!.natinfs.includes(90002));
  assert.deepEqual(ajouts("securite-routiere", [], rows, "2026-12-31"), []);
  assert.deepEqual(ajouts("securite-routiere", [], [...rows, ...neufs], "2027-01-01").map((a) => a.n), [31092, 90003]);
  // Un code retiré par l'administrateur ne revient pas.
  assert.deepEqual(ajouts("gaz-hilarant", gaz.slice(1), base, "2027-02-01"), []);
  // La règle automatique redonne le classement fait à la main.
  for (const g of GROUPES["gaz-hilarant"]) for (const c of g.natinfs) assert.equal(rubrique("gaz-hilarant", rows.find((r) => r[0] === c)?.[3] ?? ""), g.titre, String(c));
});

test("changements préparés : une règle datée du même article prend le relais ce jour-là", () => {
  for (const [cle, { des }] of Object.entries(PREPARES)) assert.ok(Object.values(REGLES).flat().some((r) => r.article === cle && r.des === des), cle);
});
