module.exports = {
  root: true,
  parser: "@typescript-eslint/parser",
  parserOptions: {
    ecmaVersion: 2021,
    sourceType: "module",
  },
  plugins: ["@typescript-eslint"],
  extends: [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "prettier",
  ],
  env: {
    browser: true,
    es2021: true,
  },
  ignorePatterns: ["dist/", "node_modules/", ".dev/", "*.cjs"],
  rules: {
    // The Lovelace card boundary requires escaping to `any` in a few spots
    // (window.customCards, ha-* element calls). Keep the rule as a warning
    // so new uses are visible, but don't fail CI on the existing ones.
    "@typescript-eslint/no-explicit-any": "warn",
    // Allow `_foo` for intentionally-unused parameters (e.g. `_tick`).
    "@typescript-eslint/no-unused-vars": [
      "error",
      { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
    ],
  },
};
