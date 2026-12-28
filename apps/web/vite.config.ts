import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

const lire = (f: string) => readFileSync(path.resolve(__dirname, f));
const VERSION = (JSON.parse(lire("package.json").toString()) as { version: string }).version;
const PNG = ["apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable.png"];
const ICONES = createHash("sha256").update(Buffer.concat(PNG.map((f) => lire(`public/${f}`)))).digest("hex").slice(0, 8);
/** Une nouvelle adresse d'icône fait relire le logo par le navigateur, y compris pour l'app installée. */
const dater = (s: string) => s.replace(/((?:apple-touch-icon|icon-(?:192|512|maskable))\.png)/g, `$1?v=${ICONES}`);

/** Génère sw.js avec la liste exacte des fichiers du build. */
function serviceWorker(): Plugin {
  return {
    name: "service-worker",
    apply: "build",
    transformIndexHtml: { order: "post", handler: dater },
    writeBundle(o) { const f = path.join(o.dir!, "manifest.webmanifest"); writeFileSync(f, dater(lire("public/manifest.webmanifest").toString())); },
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter((f) => f.startsWith("assets/") && !/html2canvas|purify|index\.es|worker-|ort-wasm/.test(f)); // options de jsPDF non utilisées ; IA chargée à la demande
      const src = readFileSync(path.resolve(__dirname, "src/sw.js"), "utf8");
      const version = createHash("sha256").update(files.join() + src + ICONES + lire("index.html") + lire("public/manifest.webmanifest")).digest("hex").slice(0, 10);
      this.emitFile({ type: "asset", fileName: "sw.js", source: src.replace("__VERSION__", version).replace("[/*__FILES__*/]", JSON.stringify([...files, `icon-192.png?v=${ICONES}`])) });
      this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ version: VERSION, icones: ICONES, nouveautes: JSON.parse(lire("src/data/nouveautes.json").toString()) }) });
    },
  };
}

export default defineConfig({
  base: "./", // fonctionne sous https://compte.github.io/depot/ sans connaître le nom du dépôt
  plugins: [react(), tailwindcss(), serviceWorker()],
  define: { __VERSION_APP__: JSON.stringify(VERSION), __ICONES__: JSON.stringify(ICONES) },
  resolve: { alias: {
    "@": path.resolve(__dirname, "src"),
    "onnxruntime-web/webgpu": "onnxruntime-web/wasm", // moteur sans carte graphique : 14 Mo au lieu de 27
  } },
  worker: { format: "es" },
});
