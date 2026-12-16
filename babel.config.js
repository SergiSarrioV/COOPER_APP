/**
 * Required by jest-expo (babel-jest) to transform TS/JSX in the component
 * tests. It mirrors the `babel-preset-expo` default that Expo's Metro config
 * already applies, so the app build is unchanged — this only makes the preset
 * explicit for the Jest transform. Component/UI tests run on jest (`*.test.tsx`);
 * the pure core/utils engines stay on vitest (`*.test.ts`).
 */
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
  };
};
