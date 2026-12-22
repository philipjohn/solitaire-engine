/** Each item paired with the one after it: `[a, b, c]` gives `[[a, b], [b, c]]`. */
export function adjacentPairs<T>(items: readonly T[]): [T, T][] {
  const pairs: [T, T][] = [];
  let previous: { value: T } | null = null;
  for (const item of items) {
    if (previous) {
      pairs.push([previous.value, item]);
    }
    previous = { value: item };
  }
  return pairs;
}
