# COOPER — brand assets

The Cooper isologo (a glossy orb + droplet) and the pipeline that turns it into
every app/landing icon. **Masters are the source of truth; the PNGs are generated.**

## Masters (edit these, exported from Procreate → SVG)

- `Cooper_Logo.svg` — **light** variant: orange→cream gradients. Reads on cream
  (soft) and on black (punchy).
- `Cooper_Logo_dark.svg` — **dark** variant: orange→black gradients, so it glows
  out of a black background. Same geometry as the light one.
- `Cooper_Logo_icon_1024.svg` — **app-icon** composition: the light mark re-laid
  full-bleed in a 1024 square (much larger, small margins) so the iOS home-screen
  icon reads big. Used only for `icon.png` / `favicon.png`; the other assets use
  the crops above.

Both share the same artwork coordinates (viewBox `0 0 1284 2778`, mark centered
at ~`608.6, 1262.4`), so the generator crops them identically.

## Regenerate every asset

```bash
npm i -D sharp        # prebuilt librsvg; NOT a project dependency
node brand/generate.js
```

`sharp` is used deliberately instead of `librsvg` from Homebrew (which compiles
from source for ~30–60 min on Intel/macOS). It renders the gradients and
`mix-blend-mode` layers identically to WebKit. The run is deterministic —
re-running produces byte-identical files.

## What it writes

| Asset | Background | Variant | Notes |
|---|---|---|---|
| `assets/images/icon.png` | cream `#F6F1E8` | light | 1024², **opaque** (no alpha → App Store safe) |
| `assets/images/favicon.png` | cream | light | 512², opaque (Expo web) |
| `assets/images/splash-icon.png` | transparent | light | floats on the cream light splash |
| `assets/images/splash-icon-dark.png` | transparent | dark | floats on the black dark splash |
| `assets/images/android-icon-foreground.png` | transparent | light | padded into the adaptive safe zone |
| `assets/images/android-icon-monochrome.png` | transparent | — | solid silhouette for Android themed icons |
| `landing/public/logo.svg` | transparent | dark | nav/footer mark on the OLED-black site |
| `landing/public/favicon.svg` | black squircle | dark | site favicon, legible on any tab |

## Design constraints baked into the pipeline

- **Cream, never white.** On pure white the light mark's cream/white parts wash
  out; on cream `#F6F1E8` it reads. Every light-context background is cream.
- **iOS icon carries no alpha** (`flatten`) and bakes no rounded corners — iOS
  applies its own squircle mask.
- **Splash is theme-matched** so the native → JS → lock/onboarding handoff never
  swaps logo variants on the same background (see `src/components/splash-logo.ts`
  and the `dark.image` in `app.json`).
