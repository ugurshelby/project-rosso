import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    // Also ignore .next in workspace apps (e.g. apps/admin/.next) — compiled output, not source.
    "**/.next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Design reference components — not production code, may contain invalid JSX syntax
    "design-components/**",
  ]),

  /**
   * React Native (apps/mobile) — Next.js/web varsayımları burada geçerli değil.
   *
   * `metro.config.js` ve `babel.config.js` Node tarafında CommonJS olarak
   * yüklenir; Metro bunları `require` ile okur, ESM `import` kabul etmez.
   * Bu yüzden `no-require-imports` yalnız bu yapılandırma dosyalarında kapatılır
   * — kaynak kodda (src/) kural aynen geçerli kalır.
   */
  {
    files: ["apps/mobile/*.js", "apps/mobile/*.cjs"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
]);

export default eslintConfig;
