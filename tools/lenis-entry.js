/* Lenis entry for the vendored browser bundle. Exposes window.Lenis as a
   classic script — no ES modules, no third-party requests, works over file://.
   Build with: npm run vendor:build (esbuild IIFE -> js/vendor/lenis.js). */
import Lenis from "lenis";

window.Lenis = Lenis;
