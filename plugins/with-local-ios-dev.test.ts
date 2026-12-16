import { describe, expect, it } from 'vitest';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('./with-local-ios-dev') as {
  addMinPodDeploymentTarget: (contents: string) => string;
  addStoreKitToScheme: (scheme: string, identifier: string) => string;
};
const { addMinPodDeploymentTarget, addStoreKitToScheme } = plugin;

// Shape of the post_install block in Expo SDK 57's iOS Podfile template.
const PODFILE = `target 'COOPER' do
  post_install do |installer|
    react_native_post_install(
      installer,
      config[:reactNativePath],
      :mac_catalyst_enabled => false,
      :ccache_enabled => ccache_enabled?(podfile_properties),
    )
  end
end
`;

const SCHEME = `<Scheme>
   <LaunchAction
      buildConfiguration = "Debug">
      <BuildableProductRunnable
         runnableDebuggingMode = "0">
      </BuildableProductRunnable>
   </LaunchAction>
   <ProfileAction>
   </ProfileAction>
</Scheme>
`;

describe('addMinPodDeploymentTarget', () => {
  it('raises pod targets below iOS 15.0 after react_native_post_install', () => {
    const out = addMinPodDeploymentTarget(PODFILE);
    const rnCall = out.indexOf('react_native_post_install(');
    const fix = out.indexOf("Gem::Version.new('15.0')");
    expect(fix).toBeGreaterThan(rnCall);
    // Still inside the post_install block (before its closing `end`).
    expect(fix).toBeLessThan(out.indexOf('  end\nend'));
    expect(out).toContain("c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.0'");
  });

  it('is idempotent across repeated prebuilds', () => {
    const once = addMinPodDeploymentTarget(PODFILE);
    expect(addMinPodDeploymentTarget(once)).toBe(once);
  });

  it('fails loudly if the Expo template no longer calls react_native_post_install', () => {
    expect(() => addMinPodDeploymentTarget("target 'COOPER' do\nend\n")).toThrow(
      /react_native_post_install/,
    );
  });
});

describe('addStoreKitToScheme', () => {
  it('adds the StoreKit configuration to the Run (Launch) action only', () => {
    const out = addStoreKitToScheme(SCHEME, '../../COOPER.storekit');
    const ref = out.indexOf('<StoreKitConfigurationFileReference');
    expect(ref).toBeGreaterThan(out.indexOf('<LaunchAction'));
    expect(ref).toBeLessThan(out.indexOf('</LaunchAction>'));
    expect(out).toContain('identifier = "../../COOPER.storekit"');
    expect(out.indexOf('<ProfileAction')).toBeGreaterThan(out.indexOf('</LaunchAction>'));
  });

  it('is idempotent across repeated prebuilds', () => {
    const once = addStoreKitToScheme(SCHEME, '../../COOPER.storekit');
    expect(addStoreKitToScheme(once, '../../COOPER.storekit')).toBe(once);
  });

  it('fails loudly if the scheme has no Launch action', () => {
    expect(() => addStoreKitToScheme('<Scheme></Scheme>', 'x')).toThrow(/LaunchAction/);
  });
});
