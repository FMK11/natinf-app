import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { SANS_CIRCONSTANCES, texteDuChef } from "../src/lib/prevention.ts";

const { rows } = JSON.parse(readFileSync(new URL("../public/data/natinf.json", import.meta.url), "utf8"));
const fiche = (r: any) => ({ natinf: r[0], nature: r[1], classe: r[2], qualification: r[3], definition: r[4], repression: r[5] });

test("chaque code NATINF a un chef de prévention complet", () => {
  for (const r of rows) {
    const t = texteDuChef(fiche(r) as never, SANS_CIRCONSTANCES);
    assert.ok(t.startsWith("Pour avoir à [lieu], le [date], en tout cas"), String(r[0]));
    assert.ok(t.includes(r[3].replace(/[.\s]+$/, "")) && t.endsWith(`Code NATINF : ${r[0]}`), String(r[0]));
    assert.ok(!/undefined|null|\.\./.test(t.replace(r[3], "").replace(r[4], "").replace(r[5], "")), String(r[0]));
  }
});

test("les circonstances saisies remplacent les crochets", () => {
  const f = fiche(rows.find((r: any) => r[0] === 21526));
  const t = texteDuChef(f as never, { lieu: " Pointe-à-Pitre ", date: "2026-12-05", heure: "14:30", faits: "circulé à 140 km/h au lieu de 80." });
  assert.ok(t.startsWith("Pour avoir à Pointe-à-Pitre, le 05/12/2026 à 14 h 30, en tout cas"));
  assert.ok(t.includes("en l'espèce circulé à 140 km/h au lieu de 80.\n\nFaits prévus par : ART.L.413-1"));
  assert.ok(!t.includes("["));
});
