// Vite pro e2e testy: místo skutečného Supabase podstrčí falešná data
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const mock = (file) => fileURLToPath(new URL("./mocks/" + file, import.meta.url));
const replacements = { "/src/api.js": mock("api.js"), "/src/supabase.js": mock("supabase.js") };

export default defineConfig({
  root: fileURLToPath(new URL("../..", import.meta.url)),
  plugins: [
    react(),
    {
      name: "e2e-mocks",
      enforce: "pre",
      async resolveId(source, importer) {
        if (!importer || importer.includes("/mocks/")) return null;
        const resolved = await this.resolve(source, importer, { skipSelf: true });
        if (!resolved) return null;
        for (const [ending, target] of Object.entries(replacements)) {
          if (resolved.id.endsWith(ending)) return target;
        }
        return null;
      },
    },
  ],
});
