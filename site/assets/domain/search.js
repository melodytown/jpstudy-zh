// 按行拼成一份可检索文本。换行分字段，空字符分记录，偏移表取代逐行字符串。
/** @template T @param {T[]} rows @param {(row:T) => string[]} fields */
export function searchIndex(rows, fields, hasReading = false) {
  const offsets = new Uint32Array(rows.length + 1);
  const text = rows.map((row, i) => {
    const key = fields(row).join("\n").toLowerCase() + "\n";
    offsets[i + 1] = offsets[i] + key.length + 1;
    return key;
  }).join("\0");
  return (query, limit) => {
    if (!query || /[\0\r\n]/.test(query)) return [];
    const exact = [], readings = [], prefixes = [], other = [];
    const field = query + "\n";
    // 每条记录只参与一次排序。同级保留原顺序，不能被先出现的模糊结果截断。
    for (let i = 0; i < rows.length && exact.length < limit; i++) {
      const at = text.indexOf(query, offsets[i]);
      if (at < 0) break;
      while (offsets[i + 1] <= at) i++;
      const start = offsets[i];
      const bucket = at === start && text.startsWith(field, start) ? exact
        : hasReading && text.startsWith(field, text.indexOf("\n", start) + 1) ? readings
        : at === start ? prefixes : other;
      if (bucket.length < limit) bucket.push(rows[i]);
    }
    return exact.concat(readings, prefixes, other).slice(0, limit);
  };
}
