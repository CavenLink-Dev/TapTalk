import { describe, expect, it } from "vitest";

import { buildCellCacheKey, parseCachedCells } from "./cell-cache";

describe("cell cache helpers", () => {
  it("builds a deterministic cache key", () => {
    expect(buildCellCacheKey("board-123")).toBe("vocalink-cells:board-123");
  });

  it("parses array payloads", () => {
    const raw = JSON.stringify([{ id: "a" }, { id: "b" }]);
    expect(parseCachedCells<{ id: string }>(raw)).toEqual([
      { id: "a" },
      { id: "b" },
    ]);
  });

  it("returns null for invalid or non-array payloads", () => {
    expect(parseCachedCells("not-json")).toBeNull();
    expect(parseCachedCells(JSON.stringify({ id: "single" }))).toBeNull();
    expect(parseCachedCells(null)).toBeNull();
  });
});
