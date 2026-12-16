// 复习（路由视图）：3D 闪卡 + FSRS 四档评分
// 版式 1:1 对齐参考站 cards 页：.fc-stage 3D 翻转、正面词+音调提示+慢速键、
// 背面暗色释义+读音+例句语境；队列=到期优先 + 新卡 3:1 混排（每轮最多 10 张新卡）
import { el, toast } from "./core/dom.js";
import { wordIndex } from "./domain/dictionary.js";
import { getJSON } from "./core/resources.js";
import { audioBtn, playWord, wordButton, slowButton } from "./components/audio-button.js";
import { rubyFrag } from "./components/ruby.js";
import { cardSummary, rate } from "./domain/review/cards.js";
import { NEW_PER_SESSION } from "./domain/review/queue.js";
import { preview, Rating, RATING_LABEL } from "./domain/review/scheduler.js";

const RATINGS = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy];

// 同一单元的卡片共用 getJSON 的请求，各自更新仍在页面中的例句槽位。
async function loadExample(row, slot) {
  try {
    const unit = row.unitId ? await getJSON(`data/units/${row.unitId}.json`) : null;
    if (!slot.isConnected) return;
    const ex = unit?.words.find(w => w.id === row.id)?.ex?.[0];
    if (!ex) { slot.textContent = "这张卡没有例句语境"; return; }
    slot.replaceChildren(
      el("div", { class: "fc-ex jp" }, rubyFrag(ex.ruby)),
      el("div", { class: "fc-exzh" }, ex.zh),
      ...(ex.audio ? [audioBtn(ex.audio)] : []),
    );
  } catch {
    if (slot.isConnected) slot.textContent = "例句暂时无法加载";
  }
}

/** @param {HTMLElement} view @param {import("./core/router.js").ViewContext} [context] */
export async function render(view, { signal, updateDue, summary } = {}) {
  const session = { done: 0, again: 0 };
  let current = null;
  const { queue, stats: st } = await (summary ?? cardSummary(true));
  if (signal?.aborted) return;
  updateDue?.(queue.length);

  view.textContent = "";
  if (!queue.length) {
    view.append(
      el("h1", { class: "page" }, "今天没有要复习的"),
      el("div", { class: "card" },
        st.total === 0
          ? el("div", {}, "还没有卡片。去 ", el("a", { href: "#/" }, "课程"), " 学第一课，点「完成本课」就会开始排复习。")
          : el("div", {}, `已学 ${st.learned} 词 · 今天复习过 ${st.reviewedToday} 张 · 到期 0 张`),
        el("div", { class: "row", style: "margin-top:12px" },
          el("a", { class: "btn", href: "#/" }, "回课程"),
          el("button", { onclick: () => location.reload() }, "刷新"),
        ),
      ),
    );
    return;
  }

  const { byId: wordMap } = await wordIndex();
  if (signal?.aborted) return;
  const counter = el("span", { id: "counter", class: "dim small" });
  const stage = el("div", { id: "stage" });
  view.append(el("div", { class: "row" },
    el("h1", {}, "复习"),
    el("span", { class: "badge" }, `到期 ${st.due}`),
    el("span", { class: "badge" }, `新卡 ${Math.min(st.fresh, NEW_PER_SESSION)}`),
    el("div", { class: "spacer" }),
    counter,
  ), stage);

  document.addEventListener("keydown", handleKey, { signal });
  showNext();
  return () => {
    document.removeEventListener("keydown", handleKey);
    current = null;
  };

  function handleKey(e) {
    if (!current) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (!current.revealed) flip();
      return;
    }
    if (current.revealed && ["1", "2", "3", "4"].includes(e.key)) submit(RATINGS[Number(e.key) - 1]);
  }

  function flip() {
    if (!current || current.revealed) return;
    current.revealed = true;
    current.els.card.classList.add("flipped");
    current.els.flipBtn.classList.add("hidden");
    current.els.gradeBox.classList.remove("hidden");
    // 保持在用户手势内触发，兼容手机浏览器的播放限制。
    current.playWord();
    if (matchMedia("(max-width: 560px)").matches) {
      const { card, gradeBox } = current.els;
      // 放得下整张卡时让评分区避开底栏，超长卡先读正文。
      if (gradeBox.getBoundingClientRect().bottom - card.getBoundingClientRect().top <= innerHeight - 64) {
        gradeBox.scrollIntoView({ block: "nearest" });
      }
    }
  }

  function showNext() {
    const row = queue.shift();
    if (!row) {
      document.removeEventListener("keydown", handleKey);
      current = null;
      stage.textContent = "";
      stage.append(el("div", { class: "card ex-result" },
        el("div", { class: "big" }, "完成"),
        el("div", {}, `复习 ${session.done} 张，其中「完全忘了」${session.again} 张。`),
        el("div", { class: "row", style: "margin-top:14px;justify-content:center" },
          el("a", { class: "btn primary", href: "#/" }, "回课程"),
          el("button", { onclick: () => location.reload() }, "再来一轮"),
        ),
      ));
      if (counter) counter.textContent = "";
      updateDue?.(); // 这一轮结束，按实际状态重算
      return;
    }

    const w = wordMap.get(row.id);
    if (!w) { showNext(); return; }
    if (counter) counter.textContent = `剩余 ${queue.length + 1}`;
    updateDue?.(queue.length + 1);

    const isNew = row.card.state === 0;
    stage.textContent = "";

    // —— 闪卡 ——
    const front = el("div", { class: "fc-face fc-front" },
      el("div", { class: "fc-tags" },
        el("span", { class: "badge" }, isNew ? "新卡" : `第 ${(row.card.reps ?? 0) + 1} 次`),
        w.p ? el("span", { class: "badge" }, `音调 ${w.p}`) : null),
      el("div", { class: "fc-mid" },
        el("div", { class: "w jp" }, w.w),
        el("div", { class: "fc-tools" },
          wordButton(w),
          slowButton(w.r || w.w),
        ),
      ),
      el("div", { class: "hint" }, "点卡片或按空格看答案"),
    );

    const back = el("div", { class: "fc-face fc-back" },
      el("div", { class: "m jp" }, w.w),
      el("div", { class: "m-read" }, [w.r, w.p ? `音调 ${w.p}` : ""].filter(Boolean).join(" · ")),
      el("div", { class: "m-zh" }, w.z),
      el("div", { class: "fc-ctx" },
        el("div", { class: "fc-ctx-label" }, "例句语境"),
        el("div", { class: "fc-ex-slot" }, el("div", { class: "dim small" }, "加载例句…"))),
      el("div", { class: "fc-tools" }, wordButton(w)),
    );

    const card = el("div", { class: "fc-card" }, front, back);
    card.addEventListener("click", flip);
    const flipBtn = el("button", { class: "fc-flip-trigger" }, "显示答案（空格）");
    flipBtn.addEventListener("click", (e) => { e.stopPropagation(); flip(); });

    const gradeBox = el("div", { class: "fc-grade hidden" });
    const pv = preview(row.card);
    for (const r of RATINGS) {
      const cls = r === Rating.Again ? "fg-again" : r === Rating.Hard ? "fg-hard" : r === Rating.Good ? "fg-good" : "fg-easy";
      const b = el("button", { class: cls, onclick: () => submit(r) },
        el("div", {}, RATING_LABEL[r]),
        el("small", {}, pv?.[r] ?? ""));
      gradeBox.append(b);
    }

    stage.append(el("div", { class: "fc-stage" }, card, flipBtn), gradeBox);
    current = {
      row, playWord: () => playWord(w), revealed: false,
      els: { card, flipBtn, gradeBox },
    };
    loadExample(row, back.querySelector(".fc-ex-slot"));
  }

  async function submit(rating) {
    if (!current?.revealed || current.saving) return;
    const pending = current;
    const { row } = pending;
    pending.saving = true;
    let updated;
    try {
      updated = await rate(row, rating);
    } catch {
      pending.saving = false;
      if (current === pending) toast("评分未保存，请重新评分");
      return;
    }
    if (current !== pending) return; // 保存期间已离开本轮复习
    current = null;
    session.done++;
    if (rating === Rating.Again) {
      session.again++;
      queue.push({ ...row, card: updated }); // 当轮重来，用新状态
    }
    showNext();
  }
}
