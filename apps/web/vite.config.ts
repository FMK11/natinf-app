import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

/** Génère sw.js avec la liste exacte des fichiers du build. */
function serviceWorker(): Plugin {
  return {
    name: "service-worker",
    apply: "build",
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter((f) => f.startsWith("assets/") && !/html2canvas|purify|index\.es/.test(f)); // options de jsPDF non utilisées
      const src = readFileSync(path.resolve(__dirname, "src/sw.js"), "utf8");
      const version = createHash("sha256").update(files.join() + src).digest("hex").slice(0, 10);
      this.emitFile({ type: "asset", fileName: "sw.js", source: src.replace("__VERSION__", version).replace("[/*__FILES__*/]", JSON.stringify(files)) });
    },
  };
}

export default defineConfig({
  base: "./", // fonctionne sous https://compte.github.io/depot/ sans connaître le nom du dépôt
  plugins: [react(), tailwindcss(), serviceWorker()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
});
