const globals = require("globals");

module.exports = [
  {
    files: ["server.js", "src/**/*.js"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "commonjs",
      globals: { ...globals.node },
    },
    rules: {
      "no-unused-vars": ["error", { argsIgnorePattern: "^_|^next$" }],
      "no-undef": "error",
    },
  },
];
