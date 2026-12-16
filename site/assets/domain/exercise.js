export const PASS_SCORE = 70;

/** @template {{type:string}} T @param {T[]} drills @returns {T[]} */
export function orderDrills(drills) {
  return [...drills.filter(d => d.type !== "zh2ja"), ...drills.filter(d => d.type === "zh2ja")];
}

/** @param {boolean[]} results */
export function exerciseScore(results) {
  const total = results.length;
  const correct = results.filter(Boolean).length;
  const pct = total ? Math.round(correct / total * 100) : 0;
  return { total, correct, pct };
}
