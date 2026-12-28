import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { NOUVELLES_LOIS } from "../src/data/nouvelles-lois.ts";
import { parseRefs } from "../src/lib/articles.ts";
import type { NatinfFile, Texte } from "../src/lib/types.ts";

const racine = new URL("../public/data/", import.meta.url);
const { rows } = JSON.parse(readFileSync(new URL("natinf.json", racine), "utf8")) as NatinfFile;
const lire = (d: string) => Object.assign({}, ...readdirSync(new URL(d, racine)).map((f) => JSON.parse(readFileSync(new URL(d + f, racine), "utf8"))));
const textes: Record<string, Texte> = lire("textes/"), anciens: Record<string, Texte[]> = lire("textes-anciens/");
const net = (s = "") => s.replace(/\s+/g, " ");

/** Une version absente de la base n'est pas une erreur : le robot de nuit peut publier un texte futur avec retard. */
test("nouvelles lois : « après » entre dans l'article à la date dite, « avant » en sort", () => {
  let vus = 0;
  for (const l of NOUVELLES_LOIS) for (const c of l.points) {
    const versions = [...(anciens[c.article] ?? []), textes[c.article]].filter((v) => v?.texte).sort((a, b) => (a.debut < b.debut ? -1 : 1));
    assert.ok(versions.length, c.article);
    const i = versions.findIndex((v) => v.debut === l.vigueur);
    if (i < 0) continue;
    vus++;
    const neuf = net(versions[i].texte), vieux = net(versions[i - 1]?.texte), nom = `${l.numero} ${c.titre}`;
    assert.ok(neuf.includes(net(c.apres)) && !vieux.includes(net(c.apres)), nom);
    if (c.avant) assert.ok(vieux.includes(net(c.avant)) && !neuf.includes(net(c.avant)), nom);
  }
  assert.ok(vus >= 60, `${vus} changements contrôlés`);
});

test("nouvelles lois : dates et numéros en ordre, codes rattachés à l'article cité", () => {
  assert.deepEqual(NOUVELLES_LOIS.map((l) => l.vigueur), NOUVELLES_LOIS.map((l) => l.vigueur).sort().reverse());
  const infractions = new Map(rows.map((r) => [r[0], `${r[4]} ${r[5]}`]));
  for (const c of NOUVELLES_LOIS.flatMap((l) => l.points)) {
    assert.deepEqual(c.codes, [...c.codes].sort((a, b) => a - b), c.titre);
    for (const n of c.codes) if (infractions.has(n)) assert.ok(parseRefs(infractions.get(n)).some((a) => a.key === c.article), `${n} ${c.article}`);
  }
});
