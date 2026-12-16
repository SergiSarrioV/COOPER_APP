/*
 * COOPER — brand asset generator.
 *
 * Single source of truth for every app/landing logo asset. Reads the two master
 * isologos (light + dark, exported from Procreate as SVG) and regenerates all
 * derived assets in place:
 *   assets/images/icon.png                    iOS/app icon — cream bg, OPAQUE (no alpha)
 *   assets/images/favicon.png                 Expo web favicon — cream bg, opaque
 *   assets/images/splash-icon.png             light splash — transparent (peach on cream)
 *   assets/images/splash-icon-dark.png        dark splash  — transparent (glow on black)
 *   assets/images/android-icon-foreground.png adaptive fg — transparent, safe-zone padded
 *   assets/images/android-icon-monochrome.png Android themed-icon silhouette
 *   landing/public/logo.svg                   nav/footer mark — dark variant, transparent
 *   landing/public/favicon.svg                site favicon — dark variant on black squircle
 *
 * Usage (from repo root):  npm i -D sharp && node brand/generate.js
 * Only dependency is `sharp` (prebuilt librsvg); it is intentionally NOT a
 * project dependency — install ad-hoc when regenerating.
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets/images');
const PUBLIC = path.join(ROOT, 'landing/public');

const innerOf = (svg) =>
  svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim();
const INNER = {
  light: innerOf(fs.readFileSync(path.join(__dirname, 'Cooper_Logo.svg'), 'utf8')),
  dark: innerOf(fs.readFileSync(path.join(__dirname, 'Cooper_Logo_dark.svg'), 'utf8')),
};
// The iOS/app icon uses a dedicated full-bleed 1024 composition (mark much larger
// than the phone-space crop) — see Cooper_Logo_icon_1024.svg.
const ICON_INNER = innerOf(fs.readFileSync(path.join(__dirname, 'Cooper_Logo_icon_1024.svg'), 'utf8'));

// Artwork center (from the master bbox) and square crops (side in user units).
const C = { x: 608.612, y: 1262.398 };
const crop = (S) => ({ x: C.x - S / 2, y: C.y - S / 2, w: S, h: S });
const CROPS = {
  icon: crop(880), // mark ~63% — elegant app-icon margins
  splash: crop(700), // mark ~79% — prominent on launch
  android: crop(1160), // mark ~48% — inside the adaptive safe zone
};
const CREAM = '#F6F1E8';
const BLACK = '#000000';

// App-icon SVG: the 1024 composition on a full cream background (rendered opaque).
const iconSvg = (size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024"><rect x="0" y="0" width="1024" height="1024" fill="${CREAM}"/>${ICON_INNER}</svg>`;

function svg({ variant, cropKey, size, bg = null, radius = 0, innerHtml }) {
  const c = CROPS[cropKey];
  const rx = radius ? ` rx="${radius}" ry="${radius}"` : '';
  const rect = bg
    ? `\n  <rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}"${rx} fill="${bg}"/>`
    : '';
  const body = innerHtml != null ? innerHtml : INNER[variant];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${c.x} ${c.y} ${c.w} ${c.h}">${rect}
  ${body}
</svg>\n`;
}

// Monochrome silhouette = open ring + spark, solid black (Android themed icon).
// Same phone-space coordinates as the light/dark masters so the crop matches.
const RING_D = 'M747.20,1122.50 A215.6,215.6 0 1 1 470.02,1122.50';
const SPARK_D =
  'M608.612,987.90 L625.41,1028.40 L665.91,1045.20 L625.41,1062.00 L608.612,1102.50 L591.81,1062.00 L551.31,1045.20 L591.81,1028.40 Z';
const MONO = `<path d="${RING_D}" fill="none" stroke="#000000" stroke-width="67.4" stroke-linecap="round"/><path d="${SPARK_D}" fill="#000000"/>`;

async function png(name, svgStr, size, flatten) {
  let img = sharp(Buffer.from(svgStr), { density: 384 }).resize(size, size, {
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  });
  if (flatten) img = img.flatten({ background: flatten });
  await img.png().toFile(path.join(ASSETS, name));
  const m = await sharp(path.join(ASSETS, name)).metadata();
  console.log(`  ${name}  ${m.width}x${m.height}  alpha=${m.hasAlpha}`);
}

async function main() {
  console.log('assets/images:');
  await png('icon.png', iconSvg(1024), 1024, CREAM);
  await png('favicon.png', iconSvg(512), 512, CREAM);
  await png('splash-icon.png', svg({ variant: 'light', cropKey: 'splash', size: 512 }), 512);
  await png('splash-icon-dark.png', svg({ variant: 'dark', cropKey: 'splash', size: 512 }), 512);
  await png('android-icon-foreground.png', svg({ variant: 'light', cropKey: 'android', size: 1024 }), 1024);
  await png('android-icon-monochrome.png', svg({ cropKey: 'android', size: 1024, innerHtml: MONO }), 1024);

  console.log('landing/public:');
  fs.writeFileSync(path.join(PUBLIC, 'logo.svg'), svg({ variant: 'dark', cropKey: 'splash', size: 64 }));
  fs.writeFileSync(
    path.join(PUBLIC, 'favicon.svg'),
    svg({ variant: 'dark', cropKey: 'icon', size: 512, bg: BLACK, radius: 194 })
  );
  console.log('  logo.svg, favicon.svg');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
