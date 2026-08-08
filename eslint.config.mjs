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
   * `metro.config.js` / `babel.config.js` Node tarafında CommonJS olarak
   * yüklenir; Metro bunları `require` ile okur, ESM `import` kabul etmez.
   * `scripts/*.js` de doğrudan `node` ile çalıştırılan yardımcı araçlardır
   * (örn. ikon üreteci) — uygulamaya paketlenmez.
   *
   * `no-require-imports` yalnız bu Node dosyalarında kapatılır; uygulama
   * kaynağında (apps/mobile/src/) kural aynen geçerli kalır.
   */
  {
    files: ["apps/mobile/*.js", "apps/mobile/*.cjs", "apps/mobile/scripts/**/*.js"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
]);

export default eslintConfig;
