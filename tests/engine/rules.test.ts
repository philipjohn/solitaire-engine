import { describe, expect, it } from "vitest";
import { type Rules, rules } from "@/engine/rules";

describe("rules", () => {
  it("defaults to draw 1, unlimited recycles and foundation→tableau allowed", () => {
    expect(rules()).toEqual({
      drawCount: 1,
      recycleLimit: null,
      foundationToTableau: true,
    });
  });

  it("overrides only the options given", () => {
    expect(rules({ drawCount: 3 })).toEqual({
      drawCount: 3,
      recycleLimit: null,
      foundationToTableau: true,
    });
    expect(rules({ recycleLimit: 2, foundationToTableau: false })).toEqual({
      drawCount: 1,
      recycleLimit: 2,
      foundationToTableau: false,
    });
  });

  it("keeps only the three rule options, so the result stays JSON-safe", () => {
    const extra = { drawCount: 3 as const, metadata: BigInt(1) };
    const result = rules(extra);
    expect(result).toEqual({
      drawCount: 3,
      recycleLimit: null,
      foundationToTableau: true,
    });
    expect(() => JSON.stringify(result)).not.toThrow();
  });

  it("reads only the three rule options", () => {
    const overrides = {
      drawCount: 3 as const,
      get unrelated(): never {
        throw new Error("read an option that isn't a rule");
      },
    };
    expect(rules(overrides).drawCount).toBe(3);
  });

  it("keeps a recycle limit of 0 or null as given", () => {
    expect(rules({ recycleLimit: 0 }).recycleLimit).toBe(0);
    expect(rules({ recycleLimit: null }).recycleLimit).toBeNull();
  });

  it("refuses overrides that aren't an object", () => {
    // Casts because callers outside TypeScript, such as a save, can send these.
    for (const bad of [false, null, 3, "draw 3", []]) {
      expect(() => rules(bad as unknown as Partial<Rules>)).toThrow(RangeError);
    }
  });

  it("refuses a draw count other than 1 or 3", () => {
    // Cast because callers outside TypeScript, such as a save, can send this.
    expect(() => rules({ drawCount: 2 as 1 })).toThrow(RangeError);
  });

  it("refuses a recycle limit that is not a whole number of passes", () => {
    for (const recycleLimit of [-1, 1.5, Number.NaN, Infinity]) {
      expect(() => rules({ recycleLimit }), String(recycleLimit)).toThrow(
        RangeError,
      );
    }
  });

  it("refuses a foundation→tableau option that is not a boolean", () => {
    expect(() =>
      rules({ foundationToTableau: "no" as unknown as boolean }),
    ).toThrow(RangeError);
  });

  it("is plain JSON-safe data, unlimited included", () => {
    const value = rules();
    expect(JSON.parse(JSON.stringify(value))).toEqual(value);
  });
});
