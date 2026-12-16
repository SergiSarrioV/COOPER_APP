// Config plugin: keeps the local iOS dev setup alive across `expo prebuild --clean`.
//
// 1. Xcode 27 fix — Xcode 27 rejects pod targets whose IPHONEOS_DEPLOYMENT_TARGET
//    is below 15.0 (it used to be a warning). react-native-svg's podspec declares
//    iOS 12.4 and its `RNSVGFilters` resource bundle inherits it, so the build fails.
//    We raise any pod target below 15.0 to 15.0 in the Podfile's post_install
//    (the app itself targets 16.4, so nothing real changes).
// 2. StoreKit Testing — points the COOPER scheme's Run action at `COOPER.storekit`
//    (repo root) so the Pro purchase works in the simulator when launched from
//    Xcode (⌘R). Archive/EAS builds ignore this setting.
//
// Lets the app run against the local StoreKit config (COOPER.storekit) in the simulator.
const fs = require('fs');
const path = require('path');
const { withPodfile, withDangerousMod } = require('expo/config-plugins');

const MIN_POD_DEPLOYMENT_TARGET = '15.0';
const PODFILE_MARKER = '# @cooper/with-local-ios-dev: min pod deployment target';
const STOREKIT_FILE = 'COOPER.storekit';

const PODFILE_SNIPPET = `
    ${PODFILE_MARKER}
    installer.pods_project.targets.each do |t|
      t.build_configurations.each do |c|
        dt = c.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if dt && Gem::Version.new(dt) < Gem::Version.new('${MIN_POD_DEPLOYMENT_TARGET}')
          c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${MIN_POD_DEPLOYMENT_TARGET}'
        end
      end
    end`;

function addMinPodDeploymentTarget(contents) {
  if (contents.includes(PODFILE_MARKER)) return contents;
  // Append right after the react_native_post_install(...) call so RN's own
  // post-install settings run first and ours have the last word.
  const rnPostInstall = /(react_native_post_install\([\s\S]*?\n\s*\))/;
  if (!rnPostInstall.test(contents)) {
    throw new Error(
      '[with-local-ios-dev] react_native_post_install(...) not found in Podfile; ' +
        'the Expo template changed — update plugins/with-local-ios-dev.js',
    );
  }
  return contents.replace(rnPostInstall, `$1\n${PODFILE_SNIPPET}`);
}

function addStoreKitToScheme(scheme, identifier) {
  if (scheme.includes('<StoreKitConfigurationFileReference')) return scheme;
  const launchEnd = /(\n\s*)<\/LaunchAction>/;
  if (!launchEnd.test(scheme)) {
    throw new Error('[with-local-ios-dev] </LaunchAction> not found in the Xcode scheme');
  }
  return scheme.replace(
    launchEnd,
    `\n      <StoreKitConfigurationFileReference\n         identifier = "${identifier}">\n      </StoreKitConfigurationFileReference>$1</LaunchAction>`,
  );
}

const withMinPodDeploymentTarget = (config) =>
  withPodfile(config, (cfg) => {
    cfg.modResults.contents = addMinPodDeploymentTarget(cfg.modResults.contents);
    return cfg;
  });

const withStoreKitScheme = (config) =>
  withDangerousMod(config, [
    'ios',
    (cfg) => {
      const { projectRoot, platformProjectRoot, projectName } = cfg.modRequest;
      if (!fs.existsSync(path.join(projectRoot, STOREKIT_FILE))) return cfg;
      const xcodeproj = path.join(platformProjectRoot, `${projectName}.xcodeproj`);
      const schemePath = path.join(xcodeproj, 'xcshareddata', 'xcschemes', `${projectName}.xcscheme`);
      if (!fs.existsSync(schemePath)) return cfg;
      // Xcode resolves the identifier relative to the .xcodeproj bundle.
      const identifier = path.relative(xcodeproj, path.join(projectRoot, STOREKIT_FILE));
      const scheme = fs.readFileSync(schemePath, 'utf8');
      fs.writeFileSync(schemePath, addStoreKitToScheme(scheme, identifier));
      return cfg;
    },
  ]);

module.exports = (config) => withStoreKitScheme(withMinPodDeploymentTarget(config));
module.exports.addMinPodDeploymentTarget = addMinPodDeploymentTarget;
module.exports.addStoreKitToScheme = addStoreKitToScheme;
