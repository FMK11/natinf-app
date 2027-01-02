import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { abreviations, definitions, dezipper } from "../scripts/sync-glossaire.ts";
import { CODES_SP, MOTS_LARGES, TERMES, TERMES_SSMSI } from "../src/data/glossaire.ts";
import { parseRefs } from "../src/lib/articles.ts";
import { assembler, chercherAbr, codesDuMot, passage, plat, type GlossaireFile } from "../src/lib/glossaire.ts";
import type { NatinfFile, Texte } from "../src/lib/types.ts";

const racine = new URL("../public/data/", import.meta.url), lire = (f: string) => JSON.parse(readFileSync(new URL(f, racine), "utf8"));
const { rows } = lire("natinf.json") as NatinfFile, parCode = new Map(rows.map((r) => [r[0], r])), g = lire("glossaire.json") as GlossaireFile;
const textes: Record<string, Texte> = Object.assign({}, ...readdirSync(new URL("textes/", racine)).filter((f) => /^\d+\.json$/.test(f)).map((f) => lire(`textes/${f}`)));

test("chaque terme cite la loi mot pour mot, avec des codes en vigueur, triés, qui visent cet article", () => {
  const fautes: string[] = [];
  for (const t of TERMES) {
    if (t.cle && !passage(t, textes)) fautes.push(`${t.terme} : passage introuvable`);
    if (!t.cle && !t.ssmsi) fautes.push(`${t.terme} : aucune source`);
    if (t.cle && g.loi[t.terme]?.texte !== passage(t, textes)?.texte) fautes.push(`${t.terme} : glossaire.json pas à jour`);
    if (t.codes.join() !== [...new Set(t.codes)].sort((a, b) => a - b).join()) fautes.push(`${t.terme} : codes non triés`);
    for (const n of t.codes) {
      const r = parCode.get(n);
      if (!r) fautes.push(`${t.terme} : ${n} absent`);
      else if (t.cle && ![...parseRefs(r[4]), ...parseRefs(r[5])].some((a) => a.key === t.cle)) fautes.push(`${t.terme} : ${n} ne cite pas ${t.cle} (${r[3].slice(0, 60)} | ${r[4]})`);
    }
  }
  assert.deepEqual(fautes, []);
});

test("les définitions de Service-Public sont complètes et réunies sous un même mot", () => {
  assert.ok(g.sp.length > 400);
  for (const [t, id, x] of g.sp) assert.ok(t && /^R\d+$/.test(id) && x && !/[<>]|&\w+;/.test(t + x), id);
  const e = assembler(TERMES, TERMES_SSMSI, g);
  assert.equal(new Set(e.map((x) => plat(x.terme))).size, e.length);
  assert.ok(e.find((x) => x.terme === "Viol")!.sp.length > 0);
});

test("l'archive et les définitions se lisent sans rien changer au texte", () => {
  const nom = Buffer.from("F1.xml"), brut = Buffer.from(`<Definition ID="R1"><Titre>Recel</Titre><Texte><Paragraphe>Cacher un bien &amp; le <b>garder</b></Paragraphe><Paragraphe>Suite</Paragraphe></Texte></Definition>`), z = deflateRawSync(brut);
  const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(nom.length, 26);
  const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(z.length, 20); c.writeUInt16LE(nom.length, 28);
  const f = Buffer.alloc(22); f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(1, 10); f.writeUInt32LE(30 + nom.length + z.length, 16);
  const [[n, contenu]] = [...dezipper(Buffer.concat([l, nom, z, c, nom, f]))];
  assert.equal(n, "F1.xml");
  assert.deepEqual(definitions(contenu().toString()), [["Recel", "R1", "Cacher un bien & le garder\nSuite"]]);
  assert.throws(() => [...dezipper(Buffer.from("pas une archive, rien à lire ici"))]);
});

test("un mot nouveau de Service-Public reçoit ses codes seulement s'il nomme l'infraction", () => {
  const l = rows.map((r): [number, string] => [r[0], plat(r[3])]), c = (t: string, d: string) => codesDuMot(t, d, l, MOTS_LARGES);
  assert.ok(c("Viol", "Toute pénétration").includes(1115));
  assert.ok(c("Faux témoignage", "Fait de mentir sous serment").includes(20066));
  assert.ok(c("Extorsion (argent)", "Infraction qui consiste à").length === 5);
  assert.deepEqual(c("Dépôt (palais de justice)", "Cellule qui se trouve au sein du palais"), []);
  assert.deepEqual(c("Omission", "Fait de ne pas faire"), []);
  assert.deepEqual(c("Crime", "Infraction la plus grave"), []);
  for (const [t, codes] of Object.entries(CODES_SP)) {
    assert.ok(g.sp.some((d) => d[0] === t), t);
    assert.deepEqual(codes, [...new Set(codes)].sort((a, b) => a - b), t);
    for (const n of codes) assert.ok(parCode.has(n), `${t} : ${n}`);
  }
  const d = process.cpuUsage(); // temps de calcul, et non heure : un ordinateur chargé ne fausse pas la mesure
  assembler(TERMES, TERMES_SSMSI, g, CODES_SP, MOTS_LARGES, rows.map((r) => [r[0], r[3]]));
  assert.ok(process.cpuUsage(d).user < 1_500_000);
});

test("abréviations NATINF : recopiées telles quelles, groupées, trouvées sans les points", () => {
  const l = g.abr!.lignes;
  assert.ok(l.length >= 80 && l.every((x) => x.every(Boolean)));
  assert.deepEqual(chercherAbr(l, "cpp")[0].slice(0, 2), ["C.P.P", "code de procédure pénale"]);
  assert.equal(chercherAbr(l, "sécurité int")[0][0], "C.S.I");
  assert.equal(chercherAbr(l, "cambriolage").length, 0);
  assert.throws(() => abreviations(Buffer.from("<html>erreur</html>")));
});
