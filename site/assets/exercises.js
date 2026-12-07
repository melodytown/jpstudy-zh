// 练习引擎：串行出题 + 分段进度条 + 结果页（≥70% 达标，≥90% 优秀）
// 题型：conjugate（活用填空）/ particle（助词四选一）/ zh2ja（中译日自评）
//      / order（排序）/ match（配对）/ listen（听音选义）/ speak（跟读）
import { el, rubySpan, speak, toast } from "./lib.js";
import { PASS_SCORE } from "./srs.js";

export function runExercises(container, drills, { onFinish } = {}) {
  let i = 0;
  const results = [];

  container.textContent = "";
  const bar = el("div", { class: "ex-progress" });
  const stage = el("div", {});
  container.append(bar, stage);
  drawBar();
  show();

  function drawBar() {
    bar.textContent = "";
    for (let k = 0; k < drills.length; k++) {
      const seg = el("i");
      if (k < i) seg.classList.add(results[k] ? "done" : "wrong");
      else if (k === i) seg.classList.add("cur");
      bar.append(seg);
    }
  }

  function show() {
    const d = drills[i];
    if (!d) { finish(); return; } // 空题组防御
    stage.textContent = "";
    const card = el("div", { class: "card" });
    card.append(el("div", { class: "row" },
      el("span", { class: "badge" }, `${i + 1} / ${drills.length}`),
      el("span", { class: "badge" }, d.typeLabel ?? TYPE_LABEL[d.type] ?? d.type)));
    stage.append(card);

    const done = (ok) => {
      results.push(ok);
      i++;
      drawBar();
      setTimeout(() => (i >= drills.length ? finish() : show()), ok ? 420 : 900);
    };

    RENDERERS[d.type](card, d, done, () => { i = results.length; finish(); });
  }

  function finish() {
    const total = results.length || 1;
    const correct = results.filter(Boolean).length;
    const pct = Math.round((correct / total) * 100);
    const verdict = pct >= 90 ? "优秀！Ausgezeichnet" : pct >= PASS_SCORE ? "通过，Gut gemacht" : "未达标，再来一组";
    stage.textContent = "";
    const card = el("div", { class: "card ex-result" });
    card.append(
      el("div", { class: "big" }, `${pct}%`),
      el("div", {}, verdict),
      el("div", { class: "dim small" }, `答对 ${correct} / ${total} 题 · 达标线 ${PASS_SCORE}%`),
      el("div", { class: "row", style: "margin-top:14px;justify-content:center" },
        el("button", { onclick: () => runExercises(container, drills, { onFinish }) }, "再来一组"),
      ),
    );
    stage.append(card);
    onFinish?.(pct);
  }
}

const TYPE_LABEL = {
  conjugate: "活用填空", particle: "助词选择", zh2ja: "中译日 · 自评",
  order: "排序", match: "配对", listen: "听音选义", speak: "跟读",
};

// —— 公共：答题卡脚手架 ——
function promptBox(card, ...kids) {
  const box = el("div", { class: "ex-prompt" }, ...kids);
  card.append(box);
  return box;
}
function finishRow(card, d, done, { ok, label, why } = {}) {
  // 判定后的反馈条 + 下一题
  const fb = el("div", { class: `ex-feedback ${ok ? "ok" : "no"}` },
    ok ? "✓ 正确" : `✗ ${label ?? `正确答案：${d.answer}`}`);
  if (why) fb.append(el("div", { class: "small" }, why));
  const next = el("button", { class: "primary", style: "margin-top:10px" }, "下一题 →");
  next.addEventListener("click", () => done(ok));
  card.append(fb, el("div", { class: "row", style: "margin-top:10px" }, next));
}

const RENDERERS = {
  // 活用填空：输入答案（汉字或假名都算对）
  conjugate(card, d, done) {
    promptBox(card,
      el("div", { class: "jp big-jp" }, d.prompt, el("span", { class: "dim small" }, `（${d.reading}）`), " → ", el("strong", {}, d.ask)),
      el("div", { class: "dim small" }, `词性：${d.pos}`),
    );
    const input = el("input", { class: "answer", placeholder: "写答案（汉字或假名都行）", style: "margin-top:10px" });
    const check = el("button", { class: "primary", style: "margin-top:10px" }, "检查");
    card.append(input, el("div", { class: "row", style: "margin-top:10px" }, check));
    let answered = false;
    const submit = () => {
      if (answered) return;
      const v = input.value.trim();
      if (!v) { toast("先写个答案"); return; }
      answered = true;
      const ok = v === d.answer || v === d.hint;
      input.disabled = true; check.disabled = true;
      finishRow(card, d, done, { ok, label: `正确答案：${d.answer}（${d.hint}）` });
    };
    check.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
  },

  // 助词四选一（通用四选一：d.prompt 可换题面）
  particle(card, d, done) {
    promptBox(card,
      el("div", { class: "jp big-jp" }, d.prompt ?? d.sentence),
      d.zh ? el("div", { class: "dim small" }, d.zh) : null,
    );
    const opts = el("div", { class: "opts" });
    for (const o of d.options) {
      const b = el("button", { class: "ex-opt" }, o);
      b.addEventListener("click", () => {
        if (opts.dataset.answered) return;
        opts.dataset.answered = "1";
        const ok = o === d.answer;
        b.classList.add(ok ? "right" : "wrong");
        if (!ok) [...opts.children].find((x) => x.textContent === d.answer)?.classList.add("right");
        finishRow(card, d, done, { ok });
      });
      opts.append(b);
    }
    card.append(el("div", { class: "dim small", style: "margin-top:8px" }, "选一个助词"), opts);
  },

  // 中译日：自评
  zh2ja(card, d, done) {
    promptBox(card, el("div", { style: "font-size:17px" }, d.zh));
    const ta = el("textarea", { rows: 2, placeholder: "试着翻译成日语", style: "margin-top:10px" });
    const reveal = el("button", { style: "margin-top:10px" }, "看答案");
    card.append(ta, el("div", { class: "row", style: "margin-top:10px" }, reveal));
    reveal.addEventListener("click", () => {
      reveal.disabled = true; ta.disabled = true;
      const ans = el("div", { class: "sentence" }, el("div", { class: "ja jp" }, rubySpan(d.ruby, "ja")));
      card.append(ans);
      const self = el("div", { class: "row", style: "margin-top:10px" },
        el("button", { class: "primary" }, "✓ 我写对了"),
        el("button", {}, "✗ 没写对"));
      self.children[0].addEventListener("click", () => { self.remove(); finishRow(card, d, done, { ok: true, label: "自评：写对了" }); });
      self.children[1].addEventListener("click", () => { self.remove(); finishRow(card, d, done, { ok: false, label: "自评：没写对" }); });
      card.append(self);
    });
  },

  // 排序：点词成句（d.hint 可换提示）
  order(card, d, done) {
    promptBox(card,
      el("div", { style: "font-size:16px" }, d.zh),
      el("div", { class: "dim small" }, d.hint ?? "点词块排出句子，点句中的词可以退回"),
    );
    const line = el("div", { class: "answer-line" });
    const bank = el("div", { class: "word-chip-bank" });
    for (const w of d.words) {
      const chip = el("button", { class: "word-chip" }, w);
      chip.addEventListener("click", () => {
        if (line.contains(chip)) { bank.append(chip); }
        else { line.append(chip); }
      });
      bank.append(chip);
    }
    const check = el("button", { class: "primary", style: "margin-top:10px" }, "检查");
    card.append(line, bank, el("div", { class: "row", style: "margin-top:10px" }, check));
    check.addEventListener("click", () => {
      const built = [...line.children].map((c) => c.textContent).join("");
      if (!built) { toast("先把词排进句子里"); return; }
      const ok = built === d.answer;
      check.disabled = true;
      bank.querySelectorAll("button").forEach((b) => (b.disabled = true));
      finishRow(card, d, done, { ok, label: `正确语序：${d.answer}` });
    });
  },

  // 配对：词 ↔ 义（错 ≤1 算对）
  match(card, d, done) {
    promptBox(card, el("div", { class: "dim small" },
      d.hint ?? "把左边的词和右边的意思连起来（点左再点右），错 1 个也算对"));
    const left = d.pairs.map(([w]) => w);
    const right = shuffle([...d.pairs.map(([, z]) => z)]);
    const picks = new Map(); // leftIndex → rightText
    const grid = el("div", { class: "match-grid" });
    const colL = el("div", {});
    const colR = el("div", {});
    let sel = null;
    left.forEach((w, k) => {
      const b = el("button", { class: "ex-opt" }, w);
      b.addEventListener("click", () => {
        if (grid.dataset.answered) return;
        sel = k;
        [...colL.children].forEach((x) => x.classList.remove("sel"));
        b.classList.add("sel");
      });
      colL.append(b);
    });
    right.forEach((z) => {
      const b = el("button", { class: "ex-opt" }, z);
      b.addEventListener("click", () => {
        if (grid.dataset.answered || sel == null) return;
        picks.set(sel, z);
        [...colL.children].forEach((x) => x.classList.remove("sel"));
        sel = null;
        colR.querySelectorAll("button").forEach((x) => x.classList.toggle("taken", x.textContent === z && !x.classList.contains("right")));
      });
      colR.append(b);
    });
    grid.append(colL, colR);
    const check = el("button", { class: "primary", style: "margin-top:10px" }, "检查");
    card.append(grid, el("div", { class: "row", style: "margin-top:10px" }, check));
    check.addEventListener("click", () => {
      if (!picks.size) { toast("先连几组"); return; }
      grid.dataset.answered = "1";
      let wrong = 0;
      d.pairs.forEach(([w, z], k) => {
        const ok = picks.get(k) === z;
        if (!ok) wrong++;
        colL.children[k].classList.add(ok ? "right" : "wrong");
      });
      check.disabled = true;
      const ok = wrong <= 1;
      finishRow(card, d, done, { ok, label: ok ? `错了 ${wrong} 个（≤1 算对）` : `错了 ${wrong} 个，正确配对：${d.pairs.map((p) => p.join(" = ")).join("；")}` });
    });
  },

  // 听音选义
  listen(card, d, done) {
    const play = el("button", { class: "listen-big" }, "▶ 播放");
    play.addEventListener("click", () => speak(d.text));
    promptBox(card, play, el("div", { class: "dim small" },
      d.hint ?? "听一遍，选出你听到的句子的意思（可重复播放）"));
    setTimeout(() => speak(d.text), 350); // 进入即自动播
    const opts = el("div", { class: "opts" });
    for (const o of d.options) {
      const b = el("button", { class: "ex-opt" }, o);
      b.addEventListener("click", () => {
        if (opts.dataset.answered) return;
        opts.dataset.answered = "1";
        const ok = o === d.answer;
        b.classList.add(ok ? "right" : "wrong");
        if (!ok) [...opts.children].find((x) => x.textContent === d.answer)?.classList.add("right");
        finishRow(card, d, done, { ok, label: `${d.label ?? "原句"}：${d.text}` });
      });
      opts.append(b);
    }
    card.append(opts);
  },

  // 跟读：浏览器语音识别（不支持时退化为自评）
  speak(card, d, done) {
    promptBox(card,
      el("div", { class: "jp big-jp" }, rubySpan(d.ruby, "ja")),
      d.zh ? el("div", { class: "dim small" }, d.zh) : null,
    );
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const playSlow = el("button", {}, "🐢 听慢速");
    playSlow.addEventListener("click", () => speak(d.text, { rate: 0.6 }));
    const play = el("button", {}, "▶ 听一遍");
    play.addEventListener("click", () => speak(d.text));
    const row = el("div", { class: "row", style: "margin-top:10px" }, play, playSlow);
    card.append(row);

    if (!SR) {
      card.append(el("div", { class: "dim small", style: "margin-top:8px" },
        "这个浏览器不支持语音识别，请自己朗读后自评。"));
      const self = el("div", { class: "row", style: "margin-top:10px" },
        el("button", { class: "primary" }, "✓ 读对了"),
        el("button", {}, "✗ 再练练"));
      self.children[0].addEventListener("click", () => { self.remove(); finishRow(card, d, done, { ok: true, label: "自评：读对了" }); });
      self.children[1].addEventListener("click", () => { self.remove(); finishRow(card, d, done, { ok: false, label: "自评：再练练" }); });
      card.append(self);
      return;
    }

    const mic = el("button", { class: "primary" }, "🎤 跟读");
    const out = el("div", { class: "dim small", style: "margin-top:8px" }, "点麦克风，读出上面的句子（最多 3 次）");
    card.append(el("div", { class: "row", style: "margin-top:10px" }, mic), out);
    let attempts = 0;
    mic.addEventListener("click", () => {
      if (attempts >= 3) return;
      attempts++;
      const rec = new SR();
      rec.lang = "ja-JP";
      rec.maxAlternatives = 3;
      out.textContent = `正在听…（第 ${attempts} 次）`;
      rec.onresult = (e) => {
        const heard = [...e.results[0]].map((a) => a.transcript);
        const score = Math.max(...heard.map((h) => similarity(h, d.text)));
        const ok = score >= 0.55;
        out.textContent = `识别：${heard[0]}　相似度 ${(score * 100).toFixed(0)}%`;
        if (ok) {
          mic.disabled = true;
          finishRow(card, d, done, { ok: true, label: "跟读通过" });
        } else if (attempts >= 3) {
          mic.disabled = true;
          finishRow(card, d, done, { ok: false, label: `正确读音：${d.text}` });
        } else {
          out.textContent += "　没达标，再试一次";
        }
      };
      rec.onerror = () => {
        out.textContent = "识别失败（可能没麦克风权限），改为自评。";
        const self = el("div", { class: "row", style: "margin-top:10px" },
          el("button", { class: "primary" }, "✓ 读对了"),
          el("button", {}, "✗ 再练练"));
        self.children[0].addEventListener("click", () => { self.remove(); finishRow(card, d, done, { ok: true, label: "自评：读对了" }); });
        self.children[1].addEventListener("click", () => { self.remove(); finishRow(card, d, done, { ok: false, label: "自评：再练练" }); });
        card.append(self);
      };
      rec.start();
    });
  },
};

// —— 工具 ——
function shuffle(a) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 相似度：归一化后按二元组 Dice 系数（日语按字符级别足够）
function similarity(a, b) {
  const norm = (s) => [...s.toLowerCase()].filter((c) => /[\p{L}\p{N}]/u.test(c)).join("");
  const x = norm(a), y = norm(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const grams = (s) => {
    const m = new Map();
    for (let i = 0; i < s.length - 1; i++) {
      const g = s.slice(i, i + 2);
      m.set(g, (m.get(g) ?? 0) + 1);
    }
    return m;
  };
  const ga = grams(x), gb = grams(y);
  let inter = 0;
  for (const [g, n] of ga) inter += Math.min(n, gb.get(g) ?? 0);
  return (2 * inter) / (x.length - 1 + y.length - 1);
}
