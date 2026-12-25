import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// No GitHub Pages o jogo fica em /NEWBRAS/; localmente, na raiz.
const base = process.env.BASE_PATH ?? "/";

export default defineConfig({
  base,
  // O banco mundial é montado num Web Worker em módulo (ver src/editor/banco.worker.ts).
  worker: { format: "es" },
  // Além do jogo, a página de teste do motor com corpo (fora dos menus).
  build: { rollupOptions: { input: { jogo: "index.html", teste: "teste-motor.html" } } },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],
      manifest: {
        name: "Craque: Histórias de Futebol",
        short_name: "Craque",
        description: "Manager de futebol com simulação em campo e editor de times.",
        lang: "pt-BR",
        theme_color: "#1D2B3A",
        background_color: "#2E6B3A",
        display: "standalone",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}", "3d/*.{json,bin}"],
        // O jogo roda sem internet: o pacote do motor (com os dois motores) passou dos 2 MiB.
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
});
