import { describe } from "./describe";

/**
 * The options a game is played under, fixed when the game starts. Plain,
 * readonly and JSON-safe. Each foundation always takes a single suit; there
 * is no option for that.
 */
export interface Rules {
  /** How many cards a draw turns from the stock to the waste. */
  readonly drawCount: 1 | 3;
  /** How many recycles (passes) are allowed; `null` means unlimited. */
  readonly recycleLimit: number | null;
  /** Whether a foundation's top card may move back to the tableau. */
  readonly foundationToTableau: boolean;
}

const DEFAULT_RULES: Rules = {
  drawCount: 1,
  recycleLimit: null,
  foundationToTableau: true,
};

/**
 * The default rules (draw 1, unlimited recycles, foundation→tableau allowed)
 * with any options given replacing them. Throws a `RangeError` for options
 * that aren't an object, a draw count other than 1 or 3, a recycle limit that isn't a whole number ≥ 0 or
 * null, or a foundation→tableau option that isn't a boolean.
 */
export function rules(overrides: Partial<Rules> = {}): Rules {
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- rules can come from outside TypeScript, such as a save
  if (typeof overrides !== "object" || overrides === null) {
    throw new RangeError(`Rules must be an object, got ${describe(overrides)}`);
  }
  if (Array.isArray(overrides)) {
    throw new RangeError("Rules must be an object, got an array");
  }
  // Only the three options are read, and only those given replace the
  // defaults, so no other property can run or end up in the rules.
  const result: Rules = {
    drawCount: option(overrides, "drawCount"),
    recycleLimit: option(overrides, "recycleLimit"),
    foundationToTableau: option(overrides, "foundationToTableau"),
  };
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- rules can come from outside TypeScript, such as a save
  if (result.drawCount !== 1 && result.drawCount !== 3) {
    throw new RangeError(
      `The draw count must be 1 or 3, got ${describe(result.drawCount)}`,
    );
  }
  const limit = result.recycleLimit;
  if (limit !== null && !(Number.isInteger(limit) && limit >= 0)) {
    throw new RangeError(
      `The recycle limit must be a whole number or null, got ${describe(limit)}`,
    );
  }
  if (typeof result.foundationToTableau !== "boolean") {
    throw new RangeError(
      `foundationToTableau must be true or false, got ${describe(result.foundationToTableau)}`,
    );
  }
  return result;
}

/** The option as given, even `null` or `undefined`, or else its default. */
function option<K extends keyof Rules>(
  overrides: Partial<Rules>,
  key: K,
): Rules[K] {
  return Object.prototype.hasOwnProperty.call(overrides, key)
    ? (overrides[key] as Rules[K])
    : DEFAULT_RULES[key];
}
