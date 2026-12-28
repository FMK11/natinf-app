import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseRefs, SHARDS } from "../src/lib/articles.ts";
import { amendeContravention } from "../src/lib/amendes.ts";
import { mesures, regles } from "../src/lib/mesures.ts";
import { emprisonnement, peineRelevee } from "../src/lib/peines.ts";
import { controles, forfaitaire } from "../src/lib/route.ts";
import type { NatinfFile, Texte } from "../src/lib/types.ts";

/* Balayage de toutes les fiches : mêmes règles, mêmes mots, chaque réponse avec son article. */
const lire = <T>(p: string): T => JSON.parse(readFileSync(new URL(`../public/data/${p}`, import.meta.url), "utf8")) as T;
const T: Record<string, Texte> = Object.assign({}, ...Array.from({ length: SHARDS }, (_, i) => lire<Record<string, Texte>>(`textes/${i}.json`)));
const de = (cle: string) => ({ key: cle, texte: T[cle]?.texte ?? "" });
const textes = { adn: de("C.P.P:706-55").texte, sansInterception: de("C.ROUTE:R121-6").texte, organisee: de("C.P.P:706-73").texte };
const fiches = lire<NatinfFile>("natinf.json").rows.filter((r) => r[1] !== "autre").map((r) => {
  const d = { nature: r[1], classe: r[2], qualification: r[3], definition: r[4], repression: r[5] };
  const repression = parseRefs(d.repression).map((a) => de(a.key)), cites = [...parseRefs(`${d.definition} ${d.repression}`).map((a) => de(a.key)), de("C.ROUTE:L232-3")];
  const f = forfaitaire(d, cites);
  return { n: r[0], d, repression, lignes: [...mesures(d, peineRelevee(d, repression), { ...textes, repression }), ...controles(d, cites), ...(f ? [f] : [])], regles: regles(d) };
});
const mot = (n: number, nom: string) => fiches.find((f) => f.n === n)!.lignes.find((m) => m.nom.startsWith(nom))?.mot;
const delai = (n: number) => fiches.find((f) => f.n === n)!.regles[1][1];

test("toutes les fiches : un vocabulaire fermé, une explication et un article", () => {
  assert.ok(fiches.length > 16000);
  const mots = /^(Possible|Obligatoire|Non|Non prévue|Aucun|Annulé|Selon le cas|Sans objet|Avec accord|De plein droit|\d points?)$/;
  for (const { n, lignes, regles: r } of fiches) {
    for (const m of lignes) {
      assert.match(m.mot, mots, `${n} ${m.nom}`);
      assert.ok(m.detail || ("citation" in m && m.citation), `${n} ${m.nom} sans explication`);
      assert.doesNotMatch(`${m.mot} ${m.detail}`, /vérifier|non relev|à confirmer/i, `${n} ${m.nom}`);
      assert.ok(m.article || /n'en prévoient pas/.test(m.detail), `${n} ${m.nom} sans article`);
    }
    assert.equal(r.length, 2, String(n));
  }
});

test("garde à vue : réponse nette dès que l'article de la peine est publié", () => {
  const cas = fiches.filter((f) => f.lignes.some((m) => m.nom === "Garde à vue" && m.mot === "Selon le cas"));
  for (const f of cas) assert.ok(f.repression.some((a) => !a.texte), `${f.n} : article présent, peine non lue`);
  assert.ok(cas.length <= 40, `${cas.length} fiches sans texte officiel`);
});

test("garde à vue, ADN et prescription : cas relus dans la loi", () => {
  assert.deepEqual([7536, 7151, 188, 3956, 2990, 25291].map((n) => mot(n, "Garde à vue")), ["Possible", "Possible", "Non", "Possible", "Non", "Non"]);
  assert.deepEqual([20295, 29739, 12269, 12209, 1426, 188, 10411, 10450, 180, 26991].map((n) => mot(n, "ADN")), ["Possible", "Possible", "Possible", "Possible", "Non", "Non", "Possible", "Non", "Non", "Possible"]);
  assert.equal(mot(20858, "Garde à vue"), "Sans objet");
  assert.match(delai(372), /^3 mois/); assert.match(delai(373), /^1 an/); assert.match(delai(1187), /^6 mois/);
  assert.match(delai(1117), /^30 ans à partir de la majorité/); assert.match(delai(1130), /^20 ans à partir de la majorité/);
  assert.equal(delai(20295), "Imprescriptible"); assert.match(delai(23800), /^1 an/); assert.match(delai(7536), /^6 ans/);
  assert.match(delai(13172), /découverte du dommage/);
});

test("toutes les fiches : la phrase de peine est entière et la durée est la même partout", () => {
  let peines = 0;
  for (const { n, d, repression } of fiches) {
    const p = repression.every((a) => a.texte) ? peineRelevee(d, repression) : undefined; // comme l'application : un texte absent, aucune peine affichée
    if (!p) continue;
    peines++;
    assert.match(p.phrase, /^(«|"|\(?[A-ZÀÉÊ]|[IVX]+\s?[.\-–—]|\d+°|[a-z]\)|[-–])/, `${n} phrase coupée : ${p.phrase.slice(0, 60)}`);
    assert.doesNotMatch(p.phrase, /non conformes? à la Constitution/, `${n}`);
    if (d.nature === "delit") assert.equal(Boolean(p.duree), emprisonnement(d, repression)?.prison, `${n} peine et garde à vue`);
    else assert.ok(p.duree, `${n} crime sans durée`);
  }
  assert.ok(peines > 2600);
});

test("toutes les contraventions : amende selon la classe, la récidive et la personne morale", () => {
  const max = (n: number) => { const f = fiches.find((x) => x.n === n)!; return amendeContravention({ natinf: n, ...f.d }).max; };
  assert.deepEqual([7553, 21264, 34565, 9791, 3058, 25945].map(max), [750, 7500, 750, 3000, undefined, undefined]);
  for (const { n, d } of fiches) if (d.nature === "contravention" && d.classe) {
    const { max: m, regle } = amendeContravention({ natinf: n, ...d });
    assert.ok(regle);
    if (m && /RECIDIVE/.test(d.qualification)) assert.equal(m, 3000, `${n}`);
  }
});

test("constat sans interception : le code de l'article compte, pas seulement son numéro", () => {
  for (const n of [24080, 24081, 24082, 24083, 26675]) assert.notEqual(mot(n, "Constat sans interception"), "Possible", `${n}`);
  assert.equal(mot(6163, "Constat sans interception"), "Possible");
});

test("personne morale : ni garde à vue ni relevés, y compris pour une contravention", () => {
  for (const n of [21264, 34565, 20858]) assert.deepEqual([mot(n, "Garde à vue"), mot(n, "Empreintes")], ["Sans objet", "Sans objet"], `${n}`);
  assert.equal(mot(32055, "Garde à vue"), "Non");
});

test("peine et garde à vue : cas relus un à un dans l'article", () => {
  const peine = (n: number) => { const f = fiches.find((x) => x.n === n)!, p = peineRelevee(f.d, f.repression); return p && [p.duree, p.amende?.replace(/\s/g, " ")]; };
  assert.deepEqual(peine(12853), [undefined, "7 500 €"], "ivresse dans une enceinte sportive : amende seule");
  assert.equal(mot(12853, "Garde à vue"), "Non");
  assert.deepEqual(peine(1556), ["1 an", "30 000 €"]);
  assert.deepEqual(peine(3303), ["5 ans", "75 000 €"]);
  assert.match(peineRelevee(fiches.find((x) => x.n === 31441)!.d, fiches.find((x) => x.n === 31441)!.repression)!.phrase, /même peine/);
});

test("garde à vue : la prison d'un alinéa cité n'est jamais oubliée", () => {
  const prison = (n: number) => { const f = fiches.find((x) => x.n === n)!; return emprisonnement(f.d, f.repression); };
  for (const n of [28074, 30068, 34895, 33561, 21064, 21066, 21067, 21068, 4433, 4493, 34157, 3107, 3478, 1388, 32563, 31522, 4967, 4968, 4990, 4991, 12541]) assert.deepEqual([n, prison(n)?.prison, prison(n)?.prolongeable], [n, true, true]);
  for (const n of [2767, 9107, 3977, 8014, 25228, 29775]) assert.deepEqual([n, prison(n)?.prison, prison(n)?.prolongeable], [n, true, false]);
  for (const n of [3108, 3477, 3475, 27980, 23215]) assert.deepEqual([n, prison(n)?.prison], [n, false]);
});
