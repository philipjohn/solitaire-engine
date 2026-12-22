import { describe, it, expect } from "vitest";
import { adjacentPairs } from "@/engine/legacy/utils/adjacentPairs";

describe("adjacentPairs", () => {
  it("pairs each item with the next", () => {
    expect(adjacentPairs([1, 2, 3])).toEqual([
      [1, 2],
      [2, 3],
    ]);
  });

  it("gives no pairs for fewer than two items", () => {
    expect(adjacentPairs([])).toEqual([]);
    expect(adjacentPairs([1])).toEqual([]);
  });

  it("keeps undefined items", () => {
    expect(adjacentPairs([undefined, 1])).toEqual([[undefined, 1]]);
  });
});
