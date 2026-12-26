// 练习引擎：串行出题 + 分段进度条 + 结果页（≥70% 达标，≥90% 优秀）
// 题型：conjugate（活用填空）/ particle（助词四选一）/ zh2ja（中译日自评）
//      / order（排序）/ match（配对）/ listen（听音选义）/ speak（跟读）
import { el, toast } from "./core/dom.js";
import { rubySpan } from "./components/ruby.js";
import { audioForText, playText } from "./services/audio.js";
import { PASS_SCORE, orderDrills, exerciseScore } from "./domain/exercise.js";
import { posLabel } from "./chinese.js";

/**
 * @param {HTMLElement} container
 * @param {Array<{type:string, typeLabel?:string, place?:string, clue?:string, unitId?:string, reviewTitle?:string, related?:{unitId:string, reviewTitle:string}}>} source
 * @param {{onFinish?: (score:number) => void, onRetry?: () => void, signal?: AbortSignal}} [options]
 */
export function runExercises(container, source, { onFinish, onRetry, signal } = {}) {
  if (signal?.aborted) return;
  // 保留两组内部的原始顺序，不修改缓存的课程数据。
  const drills = orderDrills(source);
  let i = 0;
  const results = [];
  const drafts = [];
  let cleanup, transition;
  const cancel = () => {
    clearTimeout(transition);
    cleanup?.();
    cleanup = undefined;
  };
  signal?.addEventListener("abort", cancel, { once: true });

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
    const card = el("div", { class: "card ex-card" });
    const previous = el("button", { class: "ghost ex-prev", disabled: i === 0 ? "" : undefined }, "← 上一题");
    card.append(el("div", { class: "row" },
      el("span", { class: "badge" }, `${i + 1} / ${drills.length}`),
      el("span", { class: "badge" }, d.typeLabel ?? TYPE_LABEL[d.type] ?? d.type),
      previous));
    if (d.place) {
      card.classList.add("mission-step");
      card.append(el("div", { class: "mission-clue" },
        el("div", { class: "kicker" }, "第 " + (i + 1) + " 站 · " + d.place),
        d.clue ? el("div", { class: "mission-note" }, d.clue) : null));
    }
    stage.append(card);

    // 反馈动画结束前旧按钮仍在页面上，同一道题只允许推进一次。
    let advanced = false;
    const leave = () => {
      advanced = true;
      previous.disabled = true;
      drafts[i] = card.querySelector("input, textarea")?.value;
      cancel();
    };
    previous.addEventListener("click", () => {
      if (advanced || !i) return;
      leave();
      results.pop();
      i--;
      drawBar();
      show();
    });
    const done = (ok) => {
      if (advanced) return;
      leave();
      results.push(ok);
      i++;
      drawBar();
      // 提交最后一题时立即结算，切页只取消尚未展示的下一题。
      if (i >= drills.length) finish();
      else transition = setTimeout(show, ok ? 420 : 900);
    };

    cleanup = RENDERERS[d.type](card, d, done);
    if (drafts[i] != null) card.querySelector("input, textarea").value = drafts[i];
    if (bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: "start" });
  }

  function finish() {
    signal?.removeEventListener("abort", cancel);
    const { total, correct, pct } = exerciseScore(results);
    const verdict = pct >= 90 ? "优秀！" : pct >= PASS_SCORE ? "通过！" : "未达标，再来一组";
    stage.textContent = "";
    const card = el("div", { class: "card ex-result" });
    const missed = drills.filter((d, k) => d.place && d.unitId && !results[k]);
    card.append(
      el("div", { class: "big" }, `${pct}%`),
      el("div", {}, verdict),
      el("div", { class: "dim small" }, `答对 ${correct} / ${total} 题 · 达标线 ${PASS_SCORE}%`),
      el("div", { class: "row", style: "margin-top:14px;justify-content:center" },
        el("button", { onclick: onRetry ?? (() => runExercises(container, drills, { onFinish, signal })) },
          onRetry && drills[0]?.place ? "换个故事再挑战" : "再来一组"),
      ),
    );
    if (missed.length) {
      card.append(el("div", { class: "mission-review" }, el("b", {}, "回到没答对的场景"),
        missed.flatMap(d => (d.related ? [d, d.related] : [d]).map(ref => el("a", { href: "#/unit/" + ref.unitId },
          d.place + " · " + ref.unitId.slice(1) + " " + ref.reviewTitle + " →")))));
    }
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
/** @param {{ok:boolean, label?: string, why?: string}} feedback */
function finishRow(card, d, done, feedback) {
  const { ok, label, why } = feedback;
  // 判定后的反馈条 + 下一题
  const fb = el("div", { class: `ex-feedback ${ok ? "ok" : "no"}` },
    ok ? "✓ 正确" : `✗ ${label ?? `正确答案：${d.answer}`}`);
  if (why) fb.append(el("div", { class: "small" }, why));
  const next = el("button", { class: "primary", style: "margin-top:10px" }, "下一题 →");
  next.addEventListener("click", () => {
    next.disabled = true;
    done(ok);
  });
  card.append(fb, el("div", { class: "row", style: "margin-top:10px" }, next));
}

const RENDERERS = {
  // 活用填空：输入答案（汉字或假名都算对）
  conjugate(card, d, done) {
    promptBox(card,
      el("div", { class: "jp big-jp" }, d.prompt, el("span", { class: "dim small" }, `（${d.reading}）`), " → ",
        el("strong", { class: "ex-form" }, d.ask.replace("仮定形", "假定形").replace("受身形", "被动形"))),
      el("div", { class: "dim small" }, `词性：${posLabel(d.pos)}`),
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
        finishRow(card, d, done, { ok, why: d.why });
      });
      opts.append(b);
    }
    card.append(el("div", { class: "dim small", style: "margin-top:8px" }, d.instruction ?? "选一个助词"), opts);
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
      if (d.place) ans.append(el("button", { class: "ghost small", onclick: () => playText(d.ja, { audio: d.audio }) }, "▶ 听示范"));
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
      card.querySelectorAll(".word-chip").forEach((b) => (b.disabled = true));
      finishRow(card, d, done, { ok, label: `正确语序：${d.answer}` });
    });
  },

  // 左边固定编号，右边显示所选的编号。重新选择时解除原来的配对。
  match(card, d, done) {
    const left = d.pairs.map(([word]) => word);
    const right = shuffle(d.pairs.map(([, meaning]) => meaning));
    const picks = new Map(); // 左下标 → 右下标
    let selected = null;
    const status = el("span", { class: "match-status", role: "status" });
    promptBox(card, el("div", { class: "dim small" },
      d.hint ?? "先点左边的词，再点右边的释义。错 1 个也算对。"));
    const grid = el("div", { class: "match-grid" });
    const check = el("button", { class: "primary" }, "检查");
    const option = (text, click) => el("button", { class: "ex-opt", onclick: click },
      el("span", { class: "pair-id" }), el("span", {}, text));
    const words = left.map((word, i) => option(word, () => {
      selected = selected === i ? null : i;
      draw();
    }));
    const meanings = right.map((text, j) => option(text, () => {
      const owner = [...picks].find(([, index]) => index === j)?.[0];
      if (owner != null) picks.delete(owner);
      if (selected != null) picks.set(selected, j);
      else if (owner == null) { toast("请先选择左边的词"); return; }
      selected = null;
      draw();
    }));
    words.forEach((button, i) => grid.append(button, meanings[i]));
    function draw() {
      words.forEach((button, i) => {
        button.firstChild.textContent = i + 1;
        button.classList.toggle("sel", i === selected);
        button.setAttribute("aria-pressed", i === selected);
        button.classList.toggle("paired", picks.has(i));
      });
      meanings.forEach(button => {
        button.firstChild.textContent = "";
        button.classList.remove("paired");
      });
      for (const [i, j] of picks) {
        meanings[j].firstChild.textContent = i + 1;
        meanings[j].classList.add("paired");
      }
      status.textContent = selected == null
        ? `已配对 ${picks.size} / ${left.length}`
        : `已选 ${selected + 1} 号「${left[selected]}」`;
      check.disabled = picks.size !== left.length;
    }
    draw();
    card.append(grid, el("div", { class: "row match-actions" }, status, check),
      el("div", { class: "dim small" }, "编号相同表示已配对，点右边已配对的项可取消。"));
    check.addEventListener("click", () => {
      check.disabled = true;
      const errors = [];
      for (const [i, j] of picks) {
        const ok = right[j] === d.pairs[i][1];
        if (!ok) errors.push(`${left[i]} → ${d.pairs[i][1]}`);
        for (const button of [words[i], meanings[j]]) {
          button.disabled = true;
          button.classList.remove("sel");
          button.classList.add(ok ? "right" : "wrong");
        }
      }
      status.textContent = `配对正确 ${left.length - errors.length} / ${left.length}`;
      finishRow(card, d, done, { ok: errors.length <= 1, label: `错了 ${errors.length} 个`,
        why: errors.length ? "正确配对：" + errors.join("；") : null });
    });
  },

  // 听音选义
  listen(card, d, done) {
    const play = el("button", { class: "listen-big" }, "▶ 播放");
    play.addEventListener("click", () => playText(d.text, { audio: d.audio }));
    promptBox(card, play, el("div", { class: "dim small" },
      d.hint ?? "听一遍，选出你听到的句子的意思（可重复播放）"));
    if (d.place) {
      card.append(el("details", { class: "mission-aid" }, el("summary", {}, "听不清？查看日文原句"),
        el("p", { class: "jp" }, d.text)));
    }
    const timer = setTimeout(() => { if (card.isConnected) playText(d.text, { audio: d.audio }); }, 350);
    const opts = el("div", { class: "opts" });
    for (const o of d.options) {
      const b = el("button", { class: "ex-opt" }, o);
      b.addEventListener("click", () => {
        if (opts.dataset.answered) return;
        opts.dataset.answered = "1";
        const ok = o === d.answer;
        b.classList.add(ok ? "right" : "wrong");
        if (!ok) [...opts.children].find((x) => x.textContent === d.answer)?.classList.add("right");
        finishRow(card, d, done, { ok, why: d.why, label: d.place ? `正确答案：${d.answer}` : `${d.label ?? "原句"}：${d.text}` });
      });
      opts.append(b);
    }
    card.append(opts);
    return () => clearTimeout(timer);
  },

  // 跟读：浏览器语音识别（不支持时退化为自评）
  speak(card, d, done) {
    promptBox(card,
      el("div", { class: "jp big-jp" }, rubySpan(d.ruby, "ja")),
      d.zh ? el("div", { class: "dim small" }, d.zh) : null,
    );
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const playSlow = el("button", {}, "🐢 听慢速");
    playSlow.addEventListener("click", () => {
      const file = d.audio || audioForText(d.text);
      playText(d.text, { audio: file, rate: file ? 0.7 : 0.6 });
    });
    const play = el("button", {}, "▶ 听一遍");
    play.addEventListener("click", () => playText(d.text, { audio: d.audio }));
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
    let attempts = 0, active;
    mic.addEventListener("click", () => {
      if (attempts >= 3 || active) return;
      attempts++;
      const rec = new SR();
      active = rec;
      rec.lang = "ja-JP";
      rec.maxAlternatives = 3;
      out.textContent = `正在听…（第 ${attempts} 次）`;
      rec.onend = () => { if (active === rec) active = null; };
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
        mic.disabled = true;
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
    return () => {
      if (!active) return;
      active.onresult = active.onerror = active.onend = null;
      active.abort();
    };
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
