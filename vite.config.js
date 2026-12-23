// vite.config.js
// Main contributors: Arnav, Radoa Ahmed and Jima Khadrou
// -----------------------------------------------------------------------------
// Vite is the build tool: it serves the app while we develop (npm run dev)
// and bundles it into dist/ when we deploy (npm run build).
//
// - Tailwind CSS is added as a Vite plugin (utility classes in the JSX).
// - The course requires a NON-minified build so TAs can read the deployed
//   code, so minification is off and source maps are on.
// - DEV PROXY: in production, /api/spoonacular/... is answered by our
//   Cloudflare Pages Function (functions/api/spoonacular/[[path]].js), which
//   adds the secret key. During "npm run dev" Vite plays that role instead, using
//   SPOONACULAR_KEY from the gitignored file .env.local. Either way, the key
//   never reaches the browser and there is no CORS problem (same origin).
// -----------------------------------------------------------------------------
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(function makeConfigCB({ mode }) {
  // "" = load ALL variables from .env files, not only VITE_* ones.
  // Only vite.config.js (running in Node) sees them; nothing goes to the browser.
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react(), tailwindcss()],
    build: {
      minify: false, // course requirement: deployed code must be readable
      sourcemap: true,
    },
    server: {
      port: 8080,
      proxy: {
        "/api/spoonacular": {
          target: "https://api.spoonacular.com",
          changeOrigin: true,
          rewrite: function stripPrefixCB(path) {
            return path.replace(/^\/api\/spoonacular/, "");
          },
          headers: { "x-api-key": env.SPOONACULAR_KEY || "" },
        },
      },
    },
  };
});
