import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Colours come from the theme, never from Tailwind's raw palette.
    files: ["src/**/*.tsx"],
    rules: { "no-restricted-syntax": ["error", { selector: "Literal[value=/\\b(bg|text|border|fill|stroke|ring|from|to|via)-(white|black|(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\\d+)\\b/]", message: "Use a theme colour instead." }] },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Recordings and one-off trials, which never leave this computer.
    "lab/out/**",
  ]),
]);

export default eslintConfig;
