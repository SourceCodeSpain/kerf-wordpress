import { defineConfig } from "@kerfcss/kerf";

// Kerf reads the theme's source from theme-src and writes the theme
// WordPress loads, with kerf.css. Put this folder next to wp-content.
export default defineConfig({
  brand: { hue: 250 },
  input: "theme-src",
  outDir: "wp-content/themes/kerf-classic",
});
