/** Vecteurs de sens des libellés NATINF, pour la recherche par IA sur l'appareil. Recalculés seulement si la liste officielle change. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pipeline } from "@huggingface/transformers";
import { DIM, MODELE, passage, REVISION } from "../src/ia/modele.ts";
import type { NatinfFile } from "../src/lib/types.ts";

const DATA = new URL("../public/data/", import.meta.url);
const BIN = new URL("vecteurs.bin", DATA), INFO = new URL("vecteurs.json", DATA);
const natinf = JSON.parse(readFileSync(new URL("natinf.json", DATA), "utf8")) as NatinfFile;
const cle = `${natinf.version}|${MODELE}@${REVISION}`;

if (existsSync(BIN) && existsSync(INFO) && JSON.parse(readFileSync(INFO, "utf8")).cle === cle) console.log("Vecteurs déjà à jour");
else {
  const extraire = await pipeline("feature-extraction", MODELE, { revision: REVISION, dtype: "q8" });
  const out = new Int8Array(natinf.rows.length * DIM);
  // Triés par longueur : moins de remplissage dans chaque lot, donc calcul plus rapide
  const ordre = natinf.rows.map((_, i) => i).sort((a, b) => natinf.rows[a][3].length - natinf.rows[b][3].length);
  for (let i = 0; i < ordre.length; i += 32) {
    const lot = ordre.slice(i, i + 32);
    const v = (await extraire(lot.map((k) => passage(natinf.rows[k][3])), { pooling: "mean", normalize: true })).data as Float32Array;
    lot.forEach((k, j) => { for (let d = 0; d < DIM; d++) out[k * DIM + d] = Math.max(-127, Math.min(127, Math.round(v[j * DIM + d] * 400))); });
    if (i % 3200 === 0) console.log(`${i} / ${ordre.length}`);
  }
  writeFileSync(BIN, out);
  writeFileSync(INFO, JSON.stringify({ cle, publieLe: natinf.publieLe, n: natinf.rows.length }));
  console.log(`${natinf.rows.length} libellés`);
}
