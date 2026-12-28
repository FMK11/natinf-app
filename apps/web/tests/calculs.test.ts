import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { ACTION, PEINE, calculAlcool, calculVitesse, ferie, finGardeAVue, finPrescription, finRecours, paques, reporter, vitesseRetenue } from "../src/lib/calculs.ts";
import type { Conducteur } from "../src/lib/calculs.ts";
import { NATINF_OUTILS } from "../src/data/contenus.ts";
import type { NatinfFile } from "../src/lib/types.ts";

const lire = (p: string) => JSON.parse(readFileSync(new URL(`../public/data/${p}`, import.meta.url), "utf8"));
const fiches = new Map((lire("natinf.json") as NatinfFile).rows.map((r) => [r[0], r]));

test("marge des radars, arrêté du 4 juin 2009 art. 6", () => {
  for (const [v, fixe, mouv] of [[50, 45, 40], [97, 92, 87], [99, 94, 89], [100, 95, 90], [101, 95, 90], [137, 130, 123], [138, 131, 124], [140, 133, 126], [200, 190, 180]] as const) {
    assert.equal(vitesseRetenue(v, "fixe"), fixe, `fixe ${v}`);
    assert.equal(vitesseRetenue(v, "mouvement"), mouv, `mouvement ${v}`);
    assert.equal(vitesseRetenue(v, "deduite"), v);
  }
  assert.equal(vitesseRetenue(3, "fixe"), 0);
});

test("la vitesse retenue ne recule jamais quand la vitesse mesurée monte", () => {
  for (const radar of ["fixe", "mouvement"] as const) for (let v = 1; v < 300; v++) assert.ok(vitesseRetenue(v, radar) >= vitesseRetenue(v - 1, radar), `${radar} ${v}`);
});

test("excès de vitesse, de part et d'autre de chaque seuil", () => {
  //  excès, code VMA<=50, classe, code VMA>50, classe, points, suspension, rétention
  const T: [number, number | null, number, number | null, number, number, boolean, boolean][] = [
    [0, null, 0, null, 0, 0, false, false], [1, 35273, 4, 35274, 3, 0, false, false], [4, 35273, 4, 35274, 3, 0, false, false],
    [5, 25386, 4, 25387, 3, 1, false, false], [19, 25386, 4, 25387, 3, 1, false, false],
    [20, 11302, 4, 11302, 4, 2, false, false], [29, 11302, 4, 11302, 4, 2, false, false],
    [30, 11301, 4, 11301, 4, 3, true, false], [39, 11301, 4, 11301, 4, 3, true, false],
    [40, 21527, 4, 21527, 4, 4, true, true], [49, 21527, 4, 21527, 4, 4, true, true],
    [50, 21526, 0, 21526, 0, 6, true, true], [120, 21526, 0, 21526, 0, 6, true, true],
  ];
  for (const [e, n50, c50, n, c, pts, susp, ret] of T) for (const [lim, code, cl] of [[30, n50, c50], [50, n50, c50], [51, n, c], [80, n, c], [130, n, c]] as const) {
    const r = calculVitesse(lim + e, lim, "deduite");
    assert.deepEqual([r.natinf, r.classe, r.points, r.suspension, r.retention, r.delit], [code, cl, pts, susp, ret, e >= 50], `+${e} sur ${lim}`);
  }
});

test("chaque code de vitesse a la bonne classe et la bonne tranche dans la liste officielle", () => {
  for (const lim of [50, 90]) for (let e = 1; e <= 80; e++) {
    const r = calculVitesse(lim + e, lim, "deduite"), f = fiches.get(r.natinf!)!;
    assert.equal(f[1], r.delit ? "delit" : "contravention");
    assert.equal(f[2], r.classe);
    const q = f[3].replace(/\s+/g, " ");
    const min = Number(/D'AU MOINS (\d+) ?KM/.exec(q)?.[1] ?? 0), max = Number(/INFERIEUR A (\d+) KM/.exec(q)?.[1] ?? Infinity);
    assert.ok(e >= min && e < max, `${e} hors de « ${q} »`);
    if (/INFERIEURE OU EGALE A 50/.test(q)) assert.ok(lim <= 50);
    if (/AUTORISEE SUPERIEURE A 50/.test(q)) assert.ok(lim > 50);
  }
});

test("alcoolémie, de part et d'autre de chaque seuil", () => {
  const n = (v: number, m: "air" | "sang", c: Conducteur, d = true) => calculAlcool(v, m, c, d).natinf;
  assert.deepEqual([n(0.249, "air", "general"), n(0.25, "air", "general"), n(0.399, "air", "general"), n(0.4, "air", "general")], [null, 13322, 13322, 1247]);
  assert.deepEqual([n(0.49, "sang", "general"), n(0.5, "sang", "general"), n(0.79, "sang", "general"), n(0.8, "sang", "general")], [null, 13322, 13322, 1247]);
  for (const [c, code] of [["probatoire", 31060], ["eleve", 31061], ["transport", 25434], ["ead", 33329]] as const) {
    assert.deepEqual([n(0.099, "air", c), n(0.1, "air", c), n(0.39, "air", c), n(0.4, "air", c)], [null, code, code, 1247]);
    assert.deepEqual([n(0.19, "sang", c), n(0.2, "sang", c), n(0.79, "sang", c), n(0.8, "sang", c)], [null, code, code, 1247]);
  }
});

test("accompagnateur d'un élève : seuil commun, R234-1 V", () => {
  assert.deepEqual([0.249, 0.25, 0.4].map((v) => calculAlcool(v, "air", "accompagnateur", true).natinf), [null, 31062, 1247]);
});

test("marge de l'éthylomètre, arrêté du 8 juillet 2003 art. 15", () => {
  const r = (v: number, c: "general" | "probatoire" = "general") => { const x = calculAlcool(v, "air", c, false); return [x.retenu, x.natinf]; };
  assert.deepEqual(r(0.28), [0.248, null]);
  assert.deepEqual(r(0.282), [0.25, 13322]);
  assert.deepEqual(r(0.399), [0.367, 13322]);
  assert.deepEqual(r(0.4), [0.368, 13322]);
  assert.deepEqual(r(0.43), [0.395, 13322]);
  assert.deepEqual(r(0.434), [0.399, 13322]);
  assert.deepEqual(r(0.435), [0.4, 1247]);
  assert.deepEqual(r(0.13, "probatoire"), [0.098, null]);
  assert.deepEqual(r(0.132, "probatoire"), [0.1, 31060]);
  assert.deepEqual(r(2), [1.84, 1247]);
  assert.deepEqual(r(2.1), [1.47, 1247]);
  assert.equal(calculAlcool(0.5, "sang", "general", false).retenu, 0.5);
});

test("alcoolémie : points et rétention", () => {
  assert.deepEqual(calculAlcool(0.3, "air", "general", true), { retenu: 0.3, natinf: 13322, delit: false, points: 6, retention: false, seuil: 0.25, seuilDelit: 0.4 });
  assert.deepEqual(calculAlcool(0.9, "air", "general", true), { retenu: 0.9, natinf: 1247, delit: true, points: 6, retention: true, seuil: 0.25, seuilDelit: 0.4 });
  for (const c of Object.values(NATINF_OUTILS.alcoolemie)) assert.ok(fiches.has(c));
});

test("jours fériés et report, CPP art. 801", () => {
  assert.deepEqual([2024, 2025, 2026, 2027, 2028, 2038].map(paques), ["2024-03-31", "2025-04-20", "2026-04-05", "2027-03-28", "2028-04-16", "2038-04-25"]);
  for (const d of ["2026-04-06", "2026-05-14", "2026-05-25", "2026-12-25"]) assert.ok(ferie(d), d);
  assert.ok(!ferie("2026-04-05") && !ferie("2026-04-03"));
  assert.equal(reporter("2026-05-14"), "2026-05-15");
  assert.equal(reporter("2026-05-23"), "2026-05-26"); // samedi, dimanche, lundi de Pentecôte
  assert.equal(reporter("2026-12-25"), "2026-12-28");
});

test("délais de recours", () => {
  assert.equal(finRecours("2026-06-01", "appel"), "2026-06-11");
  assert.equal(finRecours("2026-06-01", "pourvoi"), "2026-06-12");
  assert.equal(finRecours("2026-06-03", "appel"), "2026-06-15"); // samedi 13 reporté au lundi
  assert.equal(finRecours("2026-01-31", "oppositionHors"), "2026-03-02"); // 28 février, samedi
});

test("prescription, CPP art. 7 à 9 et code pénal art. 133-2 à 133-4", () => {
  const fin = (l: typeof ACTION, id: string, d: string) => finPrescription(l.find((x) => x.id === id)!, d);
  assert.equal(fin(ACTION, "contravention", "2025-03-10"), "2026-03-10");
  assert.equal(fin(ACTION, "delit", "2020-02-29"), "2026-02-28");
  assert.equal(fin(ACTION, "delitMineur10", "2010-06-01"), "2038-06-01");
  assert.equal(fin(ACTION, "crimeMineur", "2010-06-01"), "2058-06-01");
  assert.equal(fin(ACTION, "imprescriptible", "2010-06-01"), null);
  assert.equal(fin(PEINE, "contravention", "2025-03-10"), "2028-03-10");
  const mots: Record<number, string> = { 1: "une année", 3: "trois années", 6: "six années", 10: "dix années", 20: "vingt années", 30: "trente années" };
  for (const p of [...ACTION, ...PEINE]) {
    const t = Array.from({ length: 128 }, (_, i) => i).map((i) => lire(`textes/${i}.json`)[p.article]).find(Boolean).texte as string;
    assert.ok(t.includes(p.ans === null ? "imprescriptible" : mots[p.ans]), `${p.id} ${p.article}`);
    if (p.majorite) assert.ok(t.includes(`${mots[p.ans!]} révolues à compter de la majorité`), p.id);
  }
});

test("garde à vue : 24 heures réelles, même au changement d'heure", () => {
  const d = new Date("2026-03-28T20:00:00+01:00");
  assert.equal(finGardeAVue(d, 24).toISOString(), new Date("2026-03-29T21:00:00+02:00").toISOString());
});

test("alcoolémie : seuils affichés selon le conducteur", () => {
  const s = (m: "air" | "sang", c: "general" | "probatoire" | "transport" | "ead") => { const r = calculAlcool(0.1, m, c, true); return [r.seuil, r.seuilDelit]; };
  assert.deepEqual(s("air", "general"), [0.25, 0.4]);
  assert.deepEqual(s("sang", "general"), [0.5, 0.8]);
  for (const c of ["probatoire", "transport", "ead"] as const) assert.deepEqual([s("air", c), s("sang", c)], [[0.1, 0.4], [0.2, 0.8]]);
});
