/**
 * Jest runs COOPER's React Native component/UI tests on the jest-expo preset.
 * The pure core/utils engines keep running on vitest — see
 * a project decision record. The two runners are
 * split by file extension so neither sees the other's files:
 *   - jest   → `src/**\/*.test.tsx`  (components, screens; needs React Native)
 *   - vitest → `src/**\/*.test.ts`   (pure TypeScript engines)
 */
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testMatch: ['<rootDir>/src/**/*.test.tsx'],
  // Mirror the app's TS path aliases (tsconfig `@/*` → `src/*`). The CSS stub
  // MUST come first: `@/global.css` would otherwise match the `@/` catch-all
  // and Jest would try to parse a stylesheet.
  moduleNameMapper: {
    '\\.css$': '<rootDir>/src/test/style-mock.js',
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
