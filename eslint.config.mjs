import js from "@eslint/js";
import globals from "globals";
export default [
  { ignores: ["**/node_modules/**", "**/.local/**", "**/.pio/**", ".venv/**"] },
  {
    files: ["**/*.cjs", "**/*.mjs"],
    languageOptions: { ecmaVersion: 2022, globals: globals.node },
    rules: {
      ...js.configs.recommended.rules,
      "no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "no-unreachable": "error",
      "no-constant-condition": "error",
      "no-dupe-keys": "error",
      eqeqeq: "error",
    },
  },
];
