import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Temporary config for the auth-flow E2E run: proxies /api to the isolated backend on 3001 so the
// session cookie and the CSRF origin check both line up. Every plugin from vite.config.ts is
// repeated, because dropping the Tailwind plugin silently disables utility classes.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5244,
    strictPort: true,
    proxy: {
      "/api": { target: "http://localhost:3001", changeOrigin: true },
    },
  },
});
