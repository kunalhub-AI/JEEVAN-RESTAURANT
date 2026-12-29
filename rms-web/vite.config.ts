import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "lucide-react"],
          "supabase-sdk": ["@supabase/supabase-js"],
          "pdf-export": ["jspdf", "jspdf-autotable"],
          "excel-export": ["xlsx"],
        },
      },
    },
  },
});
