#!/usr/bin/env node
/**
 * Publish EAS Update for iOS + Android without bundling web or all platforms at once.
 * On Windows, `eas update --auto` (platform=all) often OOMs during Metro/Hermes export.
 */
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(root, "dist");
const tmpRoot = join(root, ".eas-export-tmp");
const easArgs = process.argv.slice(2);
const platforms = ["android", "ios"];

process.env.NODE_OPTIONS =
  process.env.NODE_OPTIONS || "--max-old-space-size=8192";
process.env.EXPO_METRO_MAX_WORKERS = process.env.EXPO_METRO_MAX_WORKERS || "1";
process.env.CI = process.env.CI || "1";

function run(command, args) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    cwd: root,
    env: process.env,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function copyExportTree(fromDir, toDir) {
  for (const name of ["_expo", "assets"]) {
    const source = join(fromDir, name);
    if (!existsSync(source)) continue;
    cpSync(source, join(toDir, name), { recursive: true, force: true });
  }
}

console.log("[eas-update-mobile] Clearing dist/ …");
rmSync(distDir, { recursive: true, force: true });
rmSync(tmpRoot, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

const mergedMetadata = { version: 0, bundler: "metro", fileMetadata: {} };
let mergedAssetmap = {};

for (const platform of platforms) {
  const platformDir = join(tmpRoot, platform);
  console.log(`[eas-update-mobile] Exporting ${platform} …`);
  run("npx", [
    "expo",
    "export",
    "--output-dir",
    platformDir,
    "--platform",
    platform,
    "--dump-sourcemap",
    "--dump-assetmap",
  ]);

  const metadata = readJson(join(platformDir, "metadata.json"));
  const assetmap = readJson(join(platformDir, "assetmap.json"));
  mergedMetadata.fileMetadata[platform] = metadata.fileMetadata[platform];
  mergedAssetmap = { ...mergedAssetmap, ...assetmap };
  copyExportTree(platformDir, distDir);
}

writeFileSync(join(distDir, "metadata.json"), JSON.stringify(mergedMetadata));
writeFileSync(join(distDir, "assetmap.json"), JSON.stringify(mergedAssetmap));
rmSync(tmpRoot, { recursive: true, force: true });

console.log("[eas-update-mobile] Publishing update …");
run("eas", ["update", "--skip-bundler", "--input-dir", "dist", ...easArgs]);
