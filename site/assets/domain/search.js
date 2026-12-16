// 字段分隔符避免相邻字段拼出原本不存在的词，命中上限后停止扫描。
/** @template T @param {T[]} rows @param {(row:T) => string[]} fields */
export function searchIndex(rows, fields) {
  const keys = rows.map(row => fields(row).join("\n").toLowerCase());
  return (query, limit) => {
    const hits = [];
    for (let i = 0; i < keys.length && hits.length < limit; i++) {
      if (keys[i].includes(query)) hits.push(rows[i]);
    }
    return hits;
  };
}
