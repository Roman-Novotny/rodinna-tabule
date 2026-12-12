// Vite pro e2e testy: místo skutečného Supabase podstrčí falešná data
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const mock = (file) => fileURLToPath(new URL("./mocks/" + file, import.meta.url));
const replacements = { "/src/api.js": mock("api.js"), "/src/supabase.js": mock("supabase.js") };

export default defineConfig({
  root: fileURLToPath(new URL("../..", import.meta.url)),
  // Veřejný klíč pro push (stejný jako na webu; není tajný)
  define: {
    "import.meta.env.VITE_VAPID_PUBLIC_KEY": JSON.stringify("BCh2NdtSd61mhoWQQQzbgtOoqs8176VqvpiJHi50z3p5uWJ0lXUOHyv-0xvmLLLnstboXk4pjBJu0FM3CNOzY6I"),
  },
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
