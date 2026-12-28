import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
export default defineConfig({
  root: "client", plugins: [react(), tailwindcss()],
  build: { outDir: "../dist/public", emptyOutDir: true },
  server: { host: "0.0.0.0", port: 5173, allowedHosts: [".replit.dev"], proxy: { "/api": "http://127.0.0.1:3000" } },
});
