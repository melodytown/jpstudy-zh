import { getJSON } from "../core/resources.js";

let index;

export async function wordIndex() {
  const words = await getJSON("data/words-lite.json");
  return index ??= buildWordIndex(words);
}

// 按词长限制候选范围。阅读和长按查词只检查句内子串，不再遍历整本词典。
export function buildWordIndex(words) {
  const byId = new Map(), surfaces = new Map();
  let maxLength = 0;
  for (const word of words) {
    byId.set(word.i, word);
    if (!word.w || surfaces.has(word.w)) continue;
    surfaces.set(word.w, { word, order: surfaces.size });
    maxLength = Math.max(maxLength, word.w.length);
  }

  function at(text, offset) {
    for (let len = Math.min(maxLength, text.length); len >= 1; len--) {
      let best;
      for (let i = Math.max(0, offset - len + 1); i <= offset && i + len <= text.length; i++) {
        const hit = surfaces.get(text.slice(i, i + len));
        if (hit && (!best || hit.order < best.order)) best = hit;
      }
      if (best) return best.word;
    }
  }

  // 阅读只标注至少两个字的词。长词优先，同长时先选靠左的。
  function matches(text) {
    const used = new Uint8Array(text.length);
    const picked = [];
    for (let len = Math.min(maxLength, text.length); len >= 2; len--) {
      for (let i = 0; i + len <= text.length; i++) {
        if (used[i] || used[i + len - 1]) continue;
        const hit = surfaces.get(text.slice(i, i + len));
        if (!hit) continue;
        used.fill(1, i, i + len);
        picked.push([i, len, hit.word]);
      }
    }
    return picked.sort((a, b) => a[0] - b[0]);
  }
  return { byId, at, matches };
}
