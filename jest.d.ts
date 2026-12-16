/// <reference types="jest" />
// Loads Jest's ambient globals (describe/it/expect/jest/beforeEach…) for the
// component test suite so `tsc --noEmit` recognizes `*.test.tsx`. The vitest
// engine tests (`*.test.ts`) import their globals from 'vitest' explicitly, so
// the two runners never collide.
