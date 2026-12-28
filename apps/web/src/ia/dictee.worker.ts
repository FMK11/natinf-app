import { env, pipeline, type AutomaticSpeechRecognitionPipeline } from "@huggingface/transformers";
import mjs from "onnxruntime-web/ort-wasm-simd-threaded.mjs?url";
import wasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";

/* Whisper base (OpenAI, licence Apache-2.0). Le son arrive en mémoire, il est transcrit ici puis oublié : ni envoi, ni enregistrement. */
export type ReponseDictee = { type: "avance"; pct: number } | { type: "pret" } | { type: "texte"; texte: string } | { type: "erreur"; message: string };
env.allowLocalModels = false;
env.backends.onnx.wasm!.wasmPaths = { mjs: new URL(mjs, self.location.href).href, wasm: new URL(wasm, self.location.href).href };
const dire = (r: ReponseDictee) => postMessage(r);
let moteur: Promise<AutomaticSpeechRecognitionPipeline> | undefined;

const charger = () => moteur ??= (async () => {
  const parts = new Map<string, [number, number]>();
  const p = await pipeline("automatic-speech-recognition", "onnx-community/whisper-base", {
    revision: "27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c", dtype: "q8", device: "wasm",
    progress_callback: (e) => {
      if (e.status !== "progress") return;
      parts.set(e.file, [e.loaded, e.total]);
      const [recu, total] = [...parts.values()].reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
      if (total > 6e7) dire({ type: "avance", pct: Math.min(99, Math.round((recu / total) * 100)) });
    },
  });
  dire({ type: "pret" });
  return p;
})().catch((e) => { moteur = undefined; throw e; });

self.onmessage = async ({ data }: MessageEvent<Float32Array | null>) => {
  try {
    const p = await charger();
    if (!data) return;
    const r = await p(data, { language: "french", task: "transcribe", chunk_length_s: 30, stride_length_s: 5 });
    dire({ type: "texte", texte: (Array.isArray(r) ? r.map((x) => x.text).join(" ") : r.text).trim() });
  } catch (e) {
    const m = e instanceof Error ? e.message : String(e);
    dire({ type: "erreur", message: /fetch|network|load failed/i.test(m) ? "Téléchargement interrompu. Vérifiez la connexion puis relancez." : "La dictée n'a pas pu démarrer sur cet appareil. Vous pouvez taper le texte." });
  }
};
