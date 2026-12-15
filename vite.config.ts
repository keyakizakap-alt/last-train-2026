import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  root: "web",
  base: "./",
  plugins: [tailwindcss()],
  build: { outDir: "../dist", emptyOutDir: true },
});
