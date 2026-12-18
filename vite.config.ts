
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const host = process.env.VITE_HOST ?? "127.0.0.1";

export default defineConfig({
  root: "src/frontend",
  plugins: [react()],
  server: {
    host,
    port: 5173,
    proxy: {
      "/api/": {
        target: "http://127.0.0.1:3000",
        changeOrigin: true
      }
    }
  }
});
