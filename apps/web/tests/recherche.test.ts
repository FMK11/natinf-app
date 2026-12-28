import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { reperes } from "../src/ia/reperes.ts";
import { shardOf } from "../src/lib/articles.ts";
import { mesures, vise } from "../src/lib/mesures.ts";
import { lireFiche, lireReponse } from "../src/lib/natinfo.ts";
import { champsDuModele, SANS_CIRCONSTANCES, texteDuChef } from "../src/lib/prevention.ts";
import { voisins } from "../src/lib/proches.ts";
import type { NatinfFile } from "../src/lib/types.ts";

const lire = (p: string) => JSON.parse(readFileSync(new URL(`../public/data/${p}`, import.meta.url), "utf8"));
const { rows } = lire("natinf.json") as NatinfFile;
const fiche = (n: number) => { const r = rows.find((x) => x[0] === n)!; return { natinf: r[0], nature: r[1], classe: r[2], qualification: r[3], definition: r[4], repression: r[5] }; };
const texte = (k: string) => lire(`textes/${shardOf(k)}.json`)[k].texte as string;

test("les faits courants mènent au bon code", () => {
  const T: [string, number[]][] = [
    ["Le conducteur a grillé le feu rouge", [210]], ["Il téléphonait en conduisant, téléphone à la main", [23800]], ["Un homme a volé une bouteille dans un magasin", [7151]],
    ["Conducteur contrôlé avec 0,60 mg/L d'alcool dans l'air expiré", [1247]], ["Taux de 0,30 mg/L dans l'air expiré", [13322]], ["Il a refusé de s’arrêter au contrôle", [50]],
    ["Il roulait sans permis de conduire", [7536]], ["Le véhicule n'était pas assuré", [6163]], ["Il a traité le policier de connard", [7886]], ["Deux individus ont frappé la victime, 10 jours d'ITT", [10864]],
    ["Il a frappé un homme, 5 jours d'ITT", [23]], ["Il a menacé de mort sa compagne", [27754, 7173]], ["Il détenait 20 grammes de résine de cannabis pour sa consommation", [180, 7991]],
    ["Il roulait à 145 km/h au lieu de 80", [21526]], ["Vitesse de 72 pour 50", [11302]], ["Il portait un couteau dans sa poche", [90]], ["Le temps était calme", []],
  ];
  for (const [t, codes] of T) assert.deepEqual(reperes(t).sort((a, b) => a - b), [...codes].sort((a, b) => a - b), t);
});

test("chaque code de repère existe dans la liste officielle", () => {
  const source = readFileSync(new URL("../src/ia/reperes.ts", import.meta.url), "utf8"), connus = new Set(rows.map((r) => r[0]));
  const codes = [...source.matchAll(/(?:, |\[|: |\? )(\d{2,5})(?=[\],) ])/g)].map((m) => Number(m[1])).filter((n) => ![20, 30, 40, 50].includes(n));
  assert.ok(codes.length > 40);
  assert.deepEqual(codes.filter((n) => !connus.has(n)), []);
});

test("codes à ne pas confondre : jamais la fiche elle-même, toujours un mot distinctif", () => {
  for (const n of [42, 7151, 21526, 23800]) {
    const v = voisins(rows, n);
    assert.ok(v.confondre.length + v.proches.length > 0, String(n));
    assert.ok([...v.confondre, ...v.proches].every((x) => x.r[0] !== n));
  }
});

test("mesures selon la nature et la peine", () => {
  const t = { adn: texte("C.P.P:706-55"), sansInterception: texte("C.ROUTE:R121-6") };
  const mot = (n: number, nom: string, duree?: string) => mesures(fiche(n), duree ? { duree, cle: "", phrase: "" } : undefined, t).find((m) => m.nom.startsWith(nom))?.mot;
  assert.equal(mot(42, "Garde à vue", "3 ans"), "Possible");
  assert.equal(mot(42, "Garde à vue"), "Selon le cas"); // sans le texte de la peine
  assert.equal(mot(210, "Garde à vue"), "Non");
  assert.equal(mot(7151, "ADN", "3 ans"), "Possible");
  assert.equal(mot(23800, "Constat sans"), "Possible");
  assert.equal(mot(23, "Photo"), "Possible"); // violences, 5e classe, R. 625-1
  assert.equal(mot(210, "Photo"), undefined);
  assert.ok(vise("les articles 222-1 à 222-18 du code pénal", "C.PENAL:222-13") && !vise("les articles 222-1 à 222-18", "C.PENAL:222-19"));
});

test("rédaction natinfo : lecture, champs et texte copié", () => {
  const brut = { numero: "1247", last_edited: "2026-04-11", chefs_prevention: { chefs: [{ corps_modele: "Pour avoir à {lieu}, le {date}, conduit {fait}.", faits: ["avec {taux} dans le sang", "avec {taux} dans l'air"] }] } };
  const r = lireFiche(lireReponse(`event: message\ndata: ${JSON.stringify({ result: { structuredContent: brut } })}\n\n`), 1);
  assert.deepEqual(champsDuModele(r.chefs[0], 1), ["taux"]);
  const t = texteDuChef(fiche(1247), { ...SANS_CIRCONSTANCES, lieu: "Lyon", date: "2026-12-28", heure: "22:15", variante: 1, champs: { taux: "0,60 mg/L" } }, r.chefs);
  assert.ok(t.startsWith("Pour avoir à Lyon, le 28/12/2026 à 22 h 15, conduit avec 0,60 mg/L dans l'air.\n\nFaits prévus par"), t);
  assert.ok(texteDuChef(fiche(1247), SANS_CIRCONSTANCES, r.chefs).includes("[taux]"));
  assert.throws(() => lireReponse(JSON.stringify({ result: { structuredContent: { error: "quota atteint" } } })), /quota/);
});

test("un départ sans laisser son identité après un choc évoque le délit de fuite", () => {
  assert.ok(reperes("Le conducteur a percuté une voiture en stationnement puis a quitté les lieux sans laisser son identité.").includes(42));
  assert.ok(!reperes("Le témoin a quitté les lieux avant notre arrivée.").includes(42));
  assert.ok(reperes("Il a cassé la vitrine du magasin.").includes(9492));
});
