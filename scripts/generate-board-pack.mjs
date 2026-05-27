/**
 * Generates downloadable AAC board pack payload (manifest + pack JSON).
 * Run: node scripts/generate-board-pack.mjs
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT_DIR = path.join(ROOT, "assets", "boards");
fs.mkdirSync(OUT_DIR, { recursive: true });

const BOARD_PRESET_ADDITIONS = {
  core: ["all done", "wait please", "not now"],
  feelings: ["overwhelmed", "frustrated", "comfortable"],
  food: ["spaghetti", "yoghurt", "smoothie"],
  outings: ["community centre", "library trip", "park walk"],
  self_care: ["brush teeth", "wash hands", "take medicine"],
};

function checksum(input) {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

const packVersion = 1;
const packPath = `boards/packs/v${packVersion}.json`;
const packPayload = {
  version: packVersion,
  updatedAt: new Date().toISOString(),
  checksum: "",
  categoryPresets: BOARD_PRESET_ADDITIONS,
};
packPayload.checksum = checksum(JSON.stringify(packPayload));

fs.writeFileSync(
  path.join(OUT_DIR, `pack.v${packVersion}.json`),
  JSON.stringify(packPayload, null, 2),
);
fs.writeFileSync(
  path.join(OUT_DIR, "manifest.json"),
  JSON.stringify(
    {
      version: packVersion,
      checksum: packPayload.checksum,
      updatedAt: packPayload.updatedAt,
      path: packPath,
    },
    null,
    2,
  ),
);

console.log(`Generated board pack: assets/boards/pack.v${packVersion}.json`);
