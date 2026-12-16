/**
 * WidgetKit extension target, generated into the Xcode project by
 * `@bacons/apple-targets` during prebuild (EAS Build runs it in the cloud).
 *
 * The color names mirror the app theme tokens in `src/constants/theme.ts` —
 * WidgetKit can't read JS, so the light/dark pairs are replicated here and
 * consumed from Swift as `Color("$name")`. Keep both files in sync.
 */

/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: 'widget',
  name: 'CooperWidget',
  displayName: 'COOPER',
  bundleIdentifier: '.widget',
  // containerBackground(for: .widget) needs 17.0; keeps the Swift free of
  // availability shims. The app itself can run on lower versions — users
  // below 17 just don't get the widget.
  deploymentTarget: '17.0',
  colors: {
    $widgetBackground: { light: '#F6F1E8', dark: '#000000' },
    $backgroundSelected: { light: '#EDE5D8', dark: '#2B2823' },
    $text: { light: '#1B1815', dark: '#F5F2ED' },
    $textSecondary: { light: '#6B645A', dark: '#A39D93' },
    $accent: '#FF5C00',
    $danger: { light: '#C93A00', dark: '#FF6961' },
  },
  entitlements: {
    'com.apple.security.application-groups': ['group.com.sergisarrio.cooper'],
  },
};
