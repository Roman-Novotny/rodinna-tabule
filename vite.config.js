import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Na GitHub Pages běží apka v podsložce (/nazev-repa/), lokálně v kořeni
  base: process.env.BASE_PATH || "/",
});
