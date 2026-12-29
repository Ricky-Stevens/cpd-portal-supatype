import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  envDir: false,
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { "/rest": { target: process.env.VITE_SUPATYPE_URL, changeOrigin: true } },
  },
});
