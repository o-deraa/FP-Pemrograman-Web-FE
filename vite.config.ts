import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  // Build-time switch for the footer note. Not a VITE_ value, so it is read here.
  const note = loadEnv(mode, ".", "").SHOW_DEMO_NOTE ?? "true";
  return {
    plugins: [react(), tailwindcss()],
    define: { "import.meta.env.SHOW_DEMO_NOTE": JSON.stringify(note) },
    server: {
      proxy: {
        "/api": {
          target: "http://localhost:3000",
          changeOrigin: true,
        },
      },
    },
  };
});
