import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    {
      name: "precache-workout-assets",
      apply: "build",
      enforce: "post",
      generateBundle(_, bundle) {
        // Include the hashed script and stylesheet on the very first offline visit.
        const assets = Object.keys(bundle)
          .filter((file) => /\.(js|css)$/.test(file))
          .map((file) => "/" + file)
          .sort();
        const worker = readFileSync(new URL("./src/sw.js", import.meta.url), "utf8");
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: `const ASSETS = ${JSON.stringify(assets)};\n${worker}`,
        });
      },
    },
  ],
  server: {
    host: "0.0.0.0",
    port: 4173,
    strictPort: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    strictPort: true,
  },
});
