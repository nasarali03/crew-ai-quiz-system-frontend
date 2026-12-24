import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // The app uses a few untyped API payloads from the FastAPI backend.
      "@typescript-eslint/no-explicit-any": "off",
      // Cosmetic only: apostrophes in JSX copy render identically.
      "react/no-unescaped-entities": "off",
      // React Compiler reports this for react-hook-form's watch(); the forms
      // work as intended and this is a compiler bailout warning, not a bug.
      "react-hooks/incompatible-library": "off",
      // Data-loading effects in this app update loading/data state after
      // fetching from the API; this is intentional and not derived state.
      "react-hooks/set-state-in-effect": "off",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
