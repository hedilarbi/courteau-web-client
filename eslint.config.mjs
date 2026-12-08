import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  { ignores: ["playwright-report/**", "test-results/**"] },
  ...compat.extends("next/core-web-vitals"),
  {
    files: ["src/**/*.{js,jsx}"],
    rules: {
      "no-console": ["error", { allow: ["warn", "error"] }],
    },
  },
  {
    files: [
      "src/domain/**/*.js",
      "src/application/**/*.js",
      "src/infrastructure/**/*.js",
      "src/app/actions.js",
      "src/app/(site)/app/route.js",
      "src/app/api/users/desabonnement/route.js",
      "src/middleware.js",
      "scripts/**/*.mjs",
    ],
    ignores: ["**/__tests__/**"],
    rules: {
      "max-lines": [
        "error",
        { max: 300, skipBlankLines: true, skipComments: true },
      ],
      "max-lines-per-function": [
        "error",
        { max: 40, skipBlankLines: true, skipComments: true },
      ],
      complexity: ["error", 10],
      "max-depth": ["error", 3],
      "max-params": ["error", 3],
    },
  },
];

export default eslintConfig;
