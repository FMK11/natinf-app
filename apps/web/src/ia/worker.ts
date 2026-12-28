import { env, pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";
import mjs from "onnxruntime-web/ort-wasm-simd-threaded.mjs?url";
import wasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import type { Row } from "../lib/types";
import { classer, type Proposition } from "./classer";
import { decouper, DIM, MODELE, question, REVISION } from "./modele";

/* Tout le calcul se fait ici, sur l'appareil. Le récit n'est envoyé nulle part ni enregistré. */

export type Demande = { type: "charger"; rows: Row[]; vecteurs: string } | { type: "chercher"; id: number; faits: string };
export type Reponse = { type: "avance"; pct: number } | { type: "pret" } | { type: "resultat"; id: number; propositions: Proposition[] } | { type: "erreur"; id?: number; message: string };

env.allowLocalModels = false;
// Moteur servi par l'app elle-même, pas par un CDN tiers
env.backends.onnx.wasm!.wasmPaths = { mjs: new URL(mjs, self.location.href).href, wasm: new URL(wasm, self.location.href).href };

let extraire: FeatureExtractionPipeline, rows: Row[], vecteurs: Int8Array;
const dire = (r: Reponse) => postMessage(r);

self.onmessage = async ({ data }: MessageEvent<Demande>) => {
  try {
    if (data.type === "charger") {
      rows = data.rows;
      const res = await fetch(data.vecteurs);
      if (!res.ok) throw new Error("Index de sens indisponible");
      vecteurs = new Int8Array(await res.arrayBuffer());
      if (vecteurs.length !== rows.length * DIM) throw new Error("Index de sens en cours de mise à jour. Réessayez demain.");
      const parts = new Map<string, [number, number]>();
      extraire = await pipeline("feature-extraction", MODELE, {
        revision: REVISION, dtype: "q8", device: "wasm",
        progress_callback: (p) => {
          if (p.status !== "progress") return;
          parts.set(p.file, [p.loaded, p.total]);
          const [recu, total] = [...parts.values()].reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
          if (total > 5e7) dire({ type: "avance", pct: Math.min(99, Math.round((recu / total) * 100)) });
        },
      });
      dire({ type: "pret" });
    } else {
      const phrases = decouper(data.faits), v = (await extraire(phrases.map(question), { pooling: "mean", normalize: true })).data as Float32Array;
      dire({ type: "resultat", id: data.id, propositions: classer(rows, vecteurs, phrases, phrases.map((_, i) => v.slice(i * DIM, (i + 1) * DIM))) });
    }
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    dire({ type: "erreur", id: data.type === "chercher" ? data.id : undefined, message: /fetch|network|load failed/i.test(m) ? "Téléchargement interrompu. Vérifiez la connexion, puis relancez : il reprend où il en était pour les fichiers déjà reçus." : m });
  }
};
