export const NEW_PER_SESSION = 10;

/** @param {{due:number, fresh:number}} counts */
export function reviewCount({ due, fresh }) {
  return due + Math.min(fresh, NEW_PER_SESSION);
}

// 每三张到期卡插一张新卡，两种输入均保持原有顺序。
/** @template T @param {T[]} due @param {T[]} fresh @returns {T[]} */
export function buildQueue(due, fresh) {
  const freshQ = fresh.slice(0, NEW_PER_SESSION);
  const q = [];
  let fi = 0;
  due.forEach((row, k) => {
    q.push(row);
    if ((k + 1) % 3 === 0 && fi < freshQ.length) q.push(freshQ[fi++]);
  });
  while (fi < freshQ.length) q.push(freshQ[fi++]);
  return q;
}
