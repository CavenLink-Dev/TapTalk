#!/usr/bin/env node
/**
 * CI-friendly check: privacy-manifest.xcprivacy exists and declares Required Reason APIs.
 * Full ios/VocaLink/PrivacyInfo.xcprivacy is emitted on EAS iOS builds via plugins/withPrivacyManifest.js.
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const manifestPath = path.join(root, "privacy-manifest.xcprivacy");

if (!fs.existsSync(manifestPath)) {
  console.error("Missing privacy-manifest.xcprivacy at repo root");
  process.exit(1);
}

const xml = fs.readFileSync(manifestPath, "utf8");
const required = [
  "NSPrivacyAccessedAPICategoryFileTimestamp",
  "NSPrivacyAccessedAPICategoryDiskSpace",
  "NSPrivacyAccessedAPICategoryUserDefaults",
  "NSPrivacyAccessedAPICategorySystemBootTime",
];

const missing = required.filter((key) => !xml.includes(key));
if (missing.length) {
  console.error(
    "privacy-manifest.xcprivacy missing API categories:",
    missing.join(", "),
  );
  process.exit(1);
}

const generated = path.join(root, "ios", "VocaLink", "PrivacyInfo.xcprivacy");
if (fs.existsSync(generated)) {
  console.log("OK: generated", path.relative(root, generated));
} else {
  console.log(
    "OK: source manifest valid (iOS copy generated on macOS/EAS prebuild)",
  );
}
