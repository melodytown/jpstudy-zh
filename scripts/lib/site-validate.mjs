function uniqueIndex(rows, kind) {
  if (!Array.isArray(rows) || !rows.length) throw new Error(`${kind}数据为空`);
  const map = new Map();
  for (const row of rows) {
    if (typeof row?.id !== "string" || !row.id) throw new Error(`${kind}缺少编号`);
    if (map.has(row.id)) throw new Error(`${kind}编号重复 ${row.id}`);
    map.set(row.id, row);
  }
  return map;
}

export function validateSource({ words, units, grammar, grammarZh, examplesZh }) {
  const byId = uniqueIndex(words, "词条");
  const gById = uniqueIndex(grammar, "语法");
  uniqueIndex(units, "课程");
  for (const unit of units) {
    if (!/^u\d{3,}$/.test(unit.id) || unit.id === "u000") throw new Error(`无效课号 ${unit.id}`);
    for (const id of unit.newWordIds) {
      if (!byId.has(id)) throw new Error(`${unit.id} 引用了不存在的词条 ${id}`);
    }
    for (const id of unit.grammar) {
      const g = gById.get(id);
      if (!g) throw new Error(`${unit.id} 引用了不存在的语法 ${id}`);
      if (!grammarZh[id]?.note?.trim()) throw new Error(`${id} 缺少中文讲解`);
      for (const { ja } of (g.examples ?? []).slice(0, 3)) {
        if (!examplesZh[ja]?.trim() || /[a-z]/i.test(examplesZh[ja])) {
          throw new Error(`${id} 缺少中文例句译文 ${ja}`);
        }
      }
    }
  }
  return { byId, gById };
}
