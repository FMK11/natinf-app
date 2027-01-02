import assert from "node:assert/strict";
import { test } from "node:test";
import { ANNONCES_OUTILS } from "../src/data/annonces.ts";
import { NOUVELLES_LOIS } from "../src/data/nouvelles-lois.ts";
import { appliquer, automatiques, composer, lienValide, type LigneNouveaute } from "../src/lib/nouveautes.ts";

const changements = { publieLe: "2026-10-20", changes: [{ n: 9, type: "ajout" }, { n: 3, type: "ajout" }, { n: 1, type: "modification" }] };
const src = { outils: ANNONCES_OUTILS, lois: NOUVELLES_LOIS, changements };
const perso = (id: string, le: string, x: Partial<LigneNouveaute> = {}): LigneNouveaute => ({ id: `perso-${id}`, rubrique: "informations", le, titre: id, detail: "", lien: "", natinfs: [], masque: false, ...x });
const voir = (jour: string, lignes: LigneNouveaute[] = []) => Object.fromEntries(composer(automatiques(src, jour), lignes, jour).map(([r, l]) => [r, l.map((x) => x.id)]));

test("les nouveautés récentes s'affichent, les anciennes cèdent la place, une rubrique vide disparaît", () => {
  const v = voir("2027-01-02");
  assert.deepEqual(v.legislation, ["loi:2026-798:2027-02-01", "loi:2020-605:2027-01-01"]);
  assert.deepEqual(v.natinf, ["natinf:2026-10-20"]);
  assert.deepEqual(automatiques(src, "2027-01-02").find((x) => x.rubrique === "natinf")!.natinfs, [3, 9]);
  assert.equal(v.outils.length, 2);
  assert.ok(!("informations" in v));
  assert.ok(!("outils" in voir("2027-06-01")));
});

test("une annonce passe devant, une seule ligne masque une nouveauté automatique, les dates sont respectées", () => {
  const l = [perso("a", "2027-01-01"), perso("b", "2027-01-02"), perso("c", "2027-01-03"), perso("d", "2026-12-01", { fin: "2027-01-01" }), perso("e", "2027-01-01", { rubrique: "outils" }), { ...perso("x", "2026-10-20"), id: "natinf:2026-10-20", rubrique: "natinf" as const, masque: true }];
  const v = voir("2027-01-02", l);
  assert.deepEqual(v.informations, ["perso-b", "perso-a"]);
  assert.equal(v.outils[0], "perso-e");
  assert.ok(!("natinf" in v));
});

test("une nouveauté automatique se modifie, se masque et se supprime", () => {
  const jour = "2027-01-02", autos = automatiques(src, jour), loi = "loi:2026-798:2027-02-01", ligne = (id: string, x: Partial<LigneNouveaute> = {}): LigneNouveaute => ({ ...perso("x", "2027-02-01"), id, rubrique: "legislation", ...x });
  const modif = ligne(`modif:${loi}`, { titre: "Mon titre" });
  assert.equal(composer(autos, [modif], jour).find(([r]) => r === "legislation")![1][0].titre, "Mon titre");
  assert.ok(!voir(jour, [modif, ligne(loi, { masque: true })]).legislation.includes(loi));
  assert.ok(!voir(jour, [ligne(`modif:${loi}`, { le: "2026-12-01", fin: "2027-01-01" })]).legislation.includes(loi));
  const apres = [modif, ligne(`suppr:${loi}`, { masque: true })];
  assert.ok(!voir(jour, apres).legislation.includes(loi));
  assert.equal(appliquer(autos, apres).length, autos.length - 1);
  // Identifiants et nombre de codes acceptés par la table (nouveautes.sql)
  for (const x of autos) { assert.match(`modif:${x.id}`, /^[A-Za-z0-9:-]{1,80}$/); assert.ok(x.natinfs.length <= 3); }
});

test("un lien mène à une page de l'app ou à une adresse https", () => {
  for (const s of ["", "/", "/outils/carteGrise", "https://www.legifrance.gouv.fr/jorf"]) assert.ok(lienValide(s), s);
  for (const s of ["javascript:alert(1)", "//site.fr", "http://site.fr", "outils", "https://x", "/a b"]) assert.ok(!lienValide(s), s);
});
