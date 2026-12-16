// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    // `landing/` (Next.js site) is a standalone project
    // with its own conventions — not part of the app's lint surface.
    ignores: ["dist/*", "landing/**"],
  },
  {
    // Component tests + the jest harness legitimately use `require()` inside
    // `jest.mock(...)` factories — the factory is hoisted above imports, so
    // `require` is the only way to reference a module there.
    files: ["**/*.test.ts", "**/*.test.tsx", "jest.setup.ts", "src/test/**"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  }
]);
