#!/usr/bin/env node
/**
 * COOPER scaffolding generator — enforces the layer hierarchy in docs/ARCHITECTURE.md.
 *
 *   npm run scaffold -- feature <kebab-name>
 *   npm run scaffold -- screen <feature> <kebab-name>
 *   npm run scaffold -- component <kebab-name> [--ui | --feature <feature>]
 *
 * Generated files compile as-is and follow the template idioms
 * (kebab-case files, Themed* components, @/ alias, i18n key parity).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const LOCALES = ['es', 'en'].map((lang) => path.join(SRC, 'i18n', 'locales', `${lang}.json`));

const KEBAB = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function toPascal(kebab) {
  return kebab.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
}

function toCamel(kebab) {
  const pascal = toPascal(kebab);
  return pascal[0].toLowerCase() + pascal.slice(1);
}

function toTitle(kebab) {
  const words = kebab.split('-').join(' ');
  return words[0].toUpperCase() + words.slice(1);
}

function assertKebab(name, what) {
  if (!KEBAB.test(name)) fail(`${what} must be kebab-case (got "${name}")`);
}

function writeFile(absPath, content) {
  if (fs.existsSync(absPath)) fail(`${path.relative(ROOT, absPath)} already exists`);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
  console.log(`✓ created ${path.relative(ROOT, absPath)}`);
}

function screenTemplate(name, namespace) {
  const Component = `${toPascal(name)}Screen`;
  return `import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export function ${Component}() {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* TODO(i18n): replace with t('${namespace}.title') once the i18n runtime is wired */}
        <ThemedText type="subtitle">${toTitle(name)}</ThemedText>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    padding: Spacing.three,
  },
});
`;
}

function componentTemplate(name) {
  const Component = toPascal(name);
  return `import { StyleSheet, type ViewProps } from 'react-native';

import { ThemedView } from '@/components/themed-view';

export type ${Component}Props = ViewProps;

export function ${Component}({ style, ...rest }: ${Component}Props) {
  return <ThemedView style={[styles.container, style]} {...rest} />;
}

const styles = StyleSheet.create({
  container: {},
});
`;
}

function addLocaleNamespace(namespace, title) {
  for (const localePath of LOCALES) {
    if (!fs.existsSync(localePath)) fail(`missing locale file ${path.relative(ROOT, localePath)}`);
    const locale = JSON.parse(fs.readFileSync(localePath, 'utf8'));
    if (!locale[namespace]) {
      locale[namespace] = { title };
      fs.writeFileSync(localePath, `${JSON.stringify(locale, null, 2)}\n`);
      console.log(`✓ added "${namespace}" namespace to ${path.relative(ROOT, localePath)}`);
    }
  }
}

function printRouteSnippet(featureName, screenComponent) {
  console.log(`
Next step — mount the screen in src/app/ (route files stay thin):

  // src/app/${featureName}.tsx  (adjust path to your navigation layout)
  export { ${screenComponent} as default } from '@/features/${featureName}';

Then run: npm run qa`);
}

function scaffoldFeature(name) {
  assertKebab(name, 'feature name');
  const featureDir = path.join(SRC, 'features', name);
  if (fs.existsSync(featureDir)) fail(`feature "${name}" already exists`);

  const namespace = toCamel(name);
  writeFile(path.join(featureDir, 'screens', `${name}-screen.tsx`), screenTemplate(name, namespace));
  writeFile(
    path.join(featureDir, 'index.ts'),
    `export { ${toPascal(name)}Screen } from './screens/${name}-screen';\n`,
  );
  fs.mkdirSync(path.join(featureDir, 'components'), { recursive: true });
  fs.mkdirSync(path.join(featureDir, 'hooks'), { recursive: true });
  addLocaleNamespace(namespace, toTitle(name));
  printRouteSnippet(name, `${toPascal(name)}Screen`);
}

function scaffoldScreen(featureName, name) {
  assertKebab(featureName, 'feature name');
  assertKebab(name, 'screen name');
  const featureDir = path.join(SRC, 'features', featureName);
  if (!fs.existsSync(featureDir)) {
    fail(`feature "${featureName}" does not exist — run: npm run scaffold -- feature ${featureName}`);
  }

  writeFile(
    path.join(featureDir, 'screens', `${name}-screen.tsx`),
    screenTemplate(name, toCamel(featureName)),
  );
  const indexPath = path.join(featureDir, 'index.ts');
  const exportLine = `export { ${toPascal(name)}Screen } from './screens/${name}-screen';\n`;
  fs.appendFileSync(indexPath, exportLine);
  console.log(`✓ exported ${toPascal(name)}Screen from ${path.relative(ROOT, indexPath)}`);
  printRouteSnippet(featureName, `${toPascal(name)}Screen`);
}

function scaffoldComponent(name, flags) {
  assertKebab(name, 'component name');
  let targetDir = path.join(SRC, 'components');
  if (flags.ui) {
    targetDir = path.join(SRC, 'components', 'ui');
  } else if (flags.feature) {
    assertKebab(flags.feature, 'feature name');
    const featureDir = path.join(SRC, 'features', flags.feature);
    if (!fs.existsSync(featureDir)) fail(`feature "${flags.feature}" does not exist`);
    targetDir = path.join(featureDir, 'components');
  }
  writeFile(path.join(targetDir, `${name}.tsx`), componentTemplate(name));
  console.log('\nRemember: shared components must not import features or data (docs/ARCHITECTURE.md).');
}

const [kind, ...rest] = process.argv.slice(2);
const flags = {};
const positional = [];
for (let i = 0; i < rest.length; i += 1) {
  if (rest[i] === '--ui') flags.ui = true;
  else if (rest[i] === '--feature') flags.feature = rest[(i += 1)];
  else positional.push(rest[i]);
}

switch (kind) {
  case 'feature':
    if (positional.length !== 1) fail('usage: npm run scaffold -- feature <kebab-name>');
    scaffoldFeature(positional[0]);
    break;
  case 'screen':
    if (positional.length !== 2) fail('usage: npm run scaffold -- screen <feature> <kebab-name>');
    scaffoldScreen(positional[0], positional[1]);
    break;
  case 'component':
    if (positional.length !== 1) {
      fail('usage: npm run scaffold -- component <kebab-name> [--ui | --feature <feature>]');
    }
    scaffoldComponent(positional[0], flags);
    break;
  default:
    fail('usage: npm run scaffold -- <feature|screen|component> …  (see docs/ARCHITECTURE.md)');
}
