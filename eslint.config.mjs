// ESLint (flat config). Roda em passo separado (`npm run lint`), não no build —
// ver `eslint.ignoreDuringBuilds` em next.config.js.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

const config = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "data/**",
      "backups/**",
      "prisma/dev.db*",
      "next-env.d.ts",
      "tsconfig.tsbuildinfo",
      // Scripts de bench/auditoria: JS solto, fora do app.
      "scripts/**",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Mesma convenção do TypeScript (noUnusedLocals/noUnusedParameters):
      // prefixo `_` marca o que é intencionalmente não usado.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
];

export default config;
