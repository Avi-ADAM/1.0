/** Where the numbers of a negotiation sit on one line, and how far one step moves — pure. */

/**
 * Positions in percent for sorted values: true to their distance, and never closer
 * than `gap` to each other, so two near offers can still be told apart and tapped.
 */
export function spread(values: number[], { edge = 7, gap = 15 } = {}): number[] {
  const n = values.length;
  if (n < 2) return values.map(() => 50);
  const [lo, hi] = [values[0], values[n - 1]];
  const room = 100 - 2 * edge;
  const least = Math.min(gap, room / (n - 1));
  const at = values.map((v) => (hi === lo ? 50 : edge + ((v - lo) / (hi - lo)) * room));
  for (let i = 1; i < n; i++) at[i] = Math.max(at[i], at[i - 1] + least);
  // Pushed past the end: give the room back, from the last one inwards.
  at[n - 1] = Math.min(at[n - 1], 100 - edge);
  for (let i = n - 2; i >= 0; i--) at[i] = Math.min(at[i], at[i + 1] - least);
  return at;
}

/** One press of plus or minus: about a twentieth of the number, in a round figure. */
export function stepFor(value: number): number {
  const v = Math.abs(value) || 0;
  if (v < 40) return 1;
  const raw = v / 20;
  const ten = 10 ** Math.floor(Math.log10(raw));
  return raw / ten >= 5 ? 5 * ten : raw / ten >= 2 ? 2 * ten : ten;
}
