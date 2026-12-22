import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { parseDealCode } from "@/engine/dealCode";
import { dealCodeFromSeed } from "@/engine/seed";

const anySeed = fc.nat({ max: 0xffffffff });

describe("dealCodeFromSeed", () => {
  it("always gives the same deal code for the same seed", async () => {
    await fc.assert(
      fc.property(anySeed, (seed) => {
        expect(dealCodeFromSeed(seed)).toBe(dealCodeFromSeed(seed));
      }),
    );
  });

  it("always gives a valid deal code", async () => {
    await fc.assert(
      fc.property(anySeed, (seed) => {
        const code = dealCodeFromSeed(seed);
        expect(parseDealCode(code), code).toMatchObject({ ok: true });
      }),
    );
  });

  it("gives different deals for different seeds", () => {
    const codes = new Set(
      [0, 1, 2, 3, 0xffffffff].map((seed) => dealCodeFromSeed(seed)),
    );
    expect(codes.size).toBe(5);
  });

  it("keeps the deal for a known seed", () => {
    // Saves store deal codes, not seeds (ADR 0001), so changing the PRNG is
    // allowed. This pin makes sure it only ever changes on purpose.
    expect(dealCodeFromSeed(1)).toBe(
      "7HAC2HKSJS2D6HQH8DQSTDQD7C6DQC8CAH4C9D3S3DTC3C3HTH5S4DKCKH8H4SJC2SKD6STS9CAS6C7DJDAD5C7S9H2C4H5D8S9S5HJH",
    );
  });

  it("rejects a seed that is not a uint32", () => {
    for (const seed of [-1, 0x100000000, 1.5, Number.NaN, Infinity]) {
      expect(() => dealCodeFromSeed(seed)).toThrow(RangeError);
    }
  });
});
