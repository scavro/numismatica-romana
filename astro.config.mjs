// @ts-check
import { defineConfig } from "astro/config";

// Sitio estatico: el catalogo no necesita servidor. Esto permite desplegarlo en
// cualquier hosting de ficheros y, mas adelante, montarlo como subcarpeta o
// consumir /api/coins.json desde Uchronia Romae.
export default defineConfig({
  site: "https://numismatica-romana.pages.dev",
  output: "static",
  trailingSlash: "ignore",
  build: {
    inlineStylesheets: "auto"
  }
});
