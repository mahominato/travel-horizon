import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";
import { fileURLToPath } from "node:url";

const api = `http://127.0.0.1:${process.env.PORT || 4173}`;

export default defineConfig({
  root: "web",
  plugins: [react()],
  css: { postcss: { plugins: [tailwindcss({ config: fileURLToPath(new URL("./tailwind.config.js", import.meta.url)) }), autoprefixer()] } },
  build: { outDir: "dist", emptyOutDir: true },
  server: {
    port: 5173,
    proxy: {
      "/api": api,
      "/uploads": api,
      "/sitemap.xml": api,
      "/robots.txt": api,
    },
  },
});
