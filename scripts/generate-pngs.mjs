/**
 * Generates all required PNG assets from canonical SVGs.
 * Run: node scripts/generate-pngs.mjs
 * Requires: sharp (npx will auto-install if not present)
 */
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
const path = require("path");
const fs = require("fs");

const ROOT = path.resolve(import.meta.url.replace("file:///", ""), "..", "..");
const BRAND = path.join(ROOT, "assets", "brand");
const ICON = path.join(ROOT, "assets", "icon");

async function svgToPng(svgPath, outPath, width, height, opts = {}) {
  const svg = fs.readFileSync(svgPath, "utf8");
  let pipeline = sharp(Buffer.from(svg)).resize(width, height, {
    fit: "contain",
    background: opts.bg || { r: 0, g: 0, b: 0, alpha: 0 },
  });
  if (opts.bg) {
    pipeline = pipeline.flatten({ background: opts.bg });
  }
  await pipeline.png().toFile(outPath);
  console.log(`  ✓ ${path.relative(ROOT, outPath)} (${width}×${height})`);
}

async function main() {
  console.log("Generating PNGs from canonical SVGs...\n");

  // ── Tile mark PNGs ──
  const tileSvg = path.join(BRAND, "tile-mark.svg");
  await svgToPng(tileSvg, path.join(BRAND, "tile-mark-128.png"), 128, 128);
  await svgToPng(tileSvg, path.join(BRAND, "tile-mark-512.png"), 512, 512);

  // ── Notification icon PNG ──
  const notifSvg = path.join(BRAND, "notification-icon.svg");
  await svgToPng(
    notifSvg,
    path.join(BRAND, "notification-icon-96.png"),
    96,
    96,
  );

  // ── App icon PNGs from master SVG ──
  const iconSvg = path.join(BRAND, "app-icon-master.svg");
  const darkSvg = path.join(BRAND, "app-icon-dark.svg");
  const tintSvg = path.join(BRAND, "app-icon-tinted.svg");

  // Main icon sizes
  const sizes = [1024, 180, 120, 80, 64, 40, 29];
  for (const s of sizes) {
    const name = s === 1024 ? "icon.png" : `icon-${s}.png`;
    await svgToPng(iconSvg, path.join(ICON, name), s, s);
  }
  // adaptive-icon (foreground — same as icon but 1024)
  await svgToPng(iconSvg, path.join(ICON, "adaptive-icon.png"), 1024, 1024);
  // Dark variant
  await svgToPng(darkSvg, path.join(ICON, "icon-dark.png"), 1024, 1024);
  // Tinted variant
  await svgToPng(tintSvg, path.join(ICON, "icon-tinted.png"), 1024, 1024);

  // ── Splash screen PNG — wordmark on pure black ──
  // Since the wordmark SVG uses a <text> element that requires font rendering,
  // we create a simple SVG with proper sizing for the splash
  const splashWidth = 1284;
  const splashHeight = 2778;
  // The wordmark SVG viewBox is 720×96 — render it at about 400px wide centered
  const wordmarkSvg = fs.readFileSync(
    path.join(BRAND, "wordmark-static.svg"),
    "utf8",
  );
  // Extract inner content, embed in a full-size splash SVG
  const wmWidth = 480;
  const wmHeight = 64;
  const wmX = (splashWidth - wmWidth) / 2;
  const wmY = splashHeight * 0.46 - wmHeight / 2; // 46% from top (optical center)

  const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${splashWidth}" height="${splashHeight}" viewBox="0 0 ${splashWidth} ${splashHeight}">
  <rect width="${splashWidth}" height="${splashHeight}" fill="#000000"/>
  <svg x="${wmX}" y="${wmY}" width="${wmWidth}" height="${wmHeight}" viewBox="0 0 720 96">
    <style>text { font-family: 'SF Pro Rounded', -apple-system, sans-serif; font-weight: 900; font-size: 74px; letter-spacing: -2.4px; }</style>
    <text x="0" y="74">
      <tspan fill="#FFFFFF">Tap</tspan><tspan fill="#0A84FF">T</tspan><tspan fill="#5A6EFF">a</tspan><tspan fill="#BF5AF2">l</tspan><tspan fill="#FF375F">k</tspan>
    </text>
  </svg>
</svg>`;

  await sharp(Buffer.from(splashSvg))
    .resize(splashWidth, splashHeight)
    .png()
    .toFile(path.join(ICON, "splash-icon.png"));
  console.log(
    `  ✓ assets/icon/splash-icon.png (${splashWidth}×${splashHeight})`,
  );

  // Also a smaller favicon
  await svgToPng(iconSvg, path.join(ICON, "favicon.png"), 64, 64);

  console.log("\nDone! All PNGs generated.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
