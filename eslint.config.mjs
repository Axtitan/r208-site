import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const names = (s) => Object.fromEntries(s.split(" ").map((n) => [n, "readonly"]));

export default defineConfig([
  // Keep the starter on the flat config export that actually runs under the pinned ESLint/Next toolchain.
  ...nextCoreWebVitals,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      // The admin pages fetch their list when they open. That is the external system this rule talks about.
      "react-hooks/set-state-in-effect": "off",
      // After making or deleting something the admin loads the next page afresh, on purpose.
      "@next/next/no-location-assign-relative-destination": "off",
    },
  },
  {
    // The website's own scripts run as they are, with no build step to catch a misspelt name.
    files: ["public/site/{app,home,parts,loader}.js"],
    languageOptions: {
      sourceType: "script",
      globals: names(
        "window document navigator location history localStorage sessionStorage performance matchMedia innerWidth innerHeight scrollX scrollY scrollTo scrollBy devicePixelRatio addEventListener removeEventListener dispatchEvent requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval getComputedStyle fetch URL URLSearchParams DOMParser Event CustomEvent MouseEvent PointerEvent KeyboardEvent Image Path2D IntersectionObserver ResizeObserver MutationObserver AudioContext AudioBuffer AbortSignal FontFace console queueMicrotask parent top self CSS THREE Lenis R208 R208Loader"
      ),
    },
    linterOptions: { reportUnusedDisableDirectives: "off" },
    rules: { "no-undef": "error", "no-redeclare": "error", "no-dupe-keys": "error", "no-const-assign": "error", "no-unused-expressions": "off", "import/no-anonymous-default-export": "off", "react-hooks/rules-of-hooks": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "public/previews/**", "public/room/**", "public/assets/**", "public/site/*.min.js", "public/site/work/**"]),
]);
