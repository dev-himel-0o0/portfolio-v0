/* Tree-shaken Motion entry for the vendored browser bundle.
   Only the APIs the site actually uses are exported; esbuild prunes the rest.
   Build with: npm run vendor:build (esbuild IIFE -> js/vendor/motion.js). */
export { animate, animateView, inView, scroll, stagger } from "motion";
