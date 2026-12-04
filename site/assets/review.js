// 复习（路由视图）：3D 闪卡 + FSRS 四档评分
// 版式 1:1 对齐参考站 cards 页：.fc-stage 3D 翻转、正面词+音调提示+慢速键、
// 背面暗色释义+读音+例句语境；队列=到期优先 + 新卡 3:1 混排（每轮最多 10 张新卡）
import { el, getJSON, audioBtn, playAudio, speak } from "./lib.js";
import { dueCards, newCards, rate, stats, preview, Rating, RATING_LABEL, NEW_PER_SESSION } from "./srs.js";

const RATINGS = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy];

let queue = [];
let wordMap = null;
let session = { done: 0, again: 0 };
let current = null; // { row, revealed, els }

export async function render(view) {
  queue = [];
  session = { done: 0, again: 0 };
  current = null;

  const [due, fresh, st, wordsLite] = await Promise.all([
    dueCards(), newCards(), stats(), getJSON("data/words-lite.json"),
  ]);
  wordMap = new Map(wordsLite.map((w) => [w.i, w]));
  queue = buildQueue(due, fresh);
  window.__updateDue?.(queue.length); // 徽标与「剩余」同口径同步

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

  view.append(el("div", { class: "row" },
    el("h1", {}, "复习"),
    el("span", { class: "badge" }, `到期 ${due.length}`),
    el("span", { class: "badge" }, `新卡 ${Math.min(fresh.length, NEW_PER_SESSION)}`),
    el("div", { class: "spacer" }),
    el("span", { id: "counter", class: "dim small" }),
  ));
  view.append(el("div", { id: "stage" }));

  document.addEventListener("keydown", handleKey);
  showNext();
  return () => {
    document.removeEventListener("keydown", handleKey);
    current = null;
  };
}

// 到期优先 + 新卡 3:1 混排（每 3 张复习卡插 1 张新卡，新卡限额用完就全走复习）
function buildQueue(due, fresh) {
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
}

// 例句语境：按卡片所属单元懒加载（getJSON 自带缓存，一轮最多多拉几个 15KB 的单元）
const exCache = new Map();
const exPending = new Map();
function loadExample(row, slot) {
  const cached = exCache.get(row.id);
  if (cached) { renderExample(slot, cached); return; }
  if (!row.unitId) {
    slot.textContent = "";
    slot.append(el("div", { class: "dim small" }, "这张卡没有例句语境"));
    return;
  }
  if (exPending.has(row.unitId)) return;
  exPending.set(row.unitId, getJSON(`data/units/${row.unitId}.json`).then((u) => {
    for (const w of u.words ?? []) {
      if (w.ex?.[0]) exCache.set(w.id, w.ex[0]);
    }
    exPending.delete(row.unitId);
    const ex = exCache.get(row.id);
    if (ex && slot.isConnected) renderExample(slot, ex);
  }).catch(() => exPending.delete(row.unitId)));
}

function renderExample(slot, ex) {
  slot.textContent = "";
  slot.append(
    el("div", { class: "fc-ex jp" }, [...(ex.ruby ?? [])].map(([base, rt]) =>
      rt ? el("ruby", {}, base, el("rt", {}, rt)) : document.createTextNode(base))),
    el("div", { class: "fc-exzh" }, ex.zh),
    ex.audio ? audioBtn(ex.audio) : null,
  );
}

function showNext() {
  const row = queue.shift();
  const stage = document.getElementById("stage");
  const counter = document.getElementById("counter");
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
    window.__updateDue?.(); // 这一轮结束，按实际状态重算
    return;
  }

  const w = wordMap.get(row.id);
  if (!w) { showNext(); return; }
  if (counter) counter.textContent = `剩余 ${queue.length + 1}`;
  window.__updateDue?.(queue.length + 1);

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
        w.a
          ? el("button", { class: "play", title: "播放", onclick: (e) => { e.stopPropagation(); playAudio(w.a); } }, "▶")
          : el("button", { class: "play", title: "系统语音", onclick: (e) => { e.stopPropagation(); speak(w.w); } }, "🗣"),
        el("button", { class: "play", title: "慢速", onclick: (e) => { e.stopPropagation(); speak(w.r || w.w, { rate: 0.6 }); } }, "🐢"),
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
    el("div", { class: "fc-tools" },
      w.a
        ? el("button", { class: "play", onclick: (e) => { e.stopPropagation(); playAudio(w.a); } }, "▶")
        : el("button", { class: "play", onclick: (e) => { e.stopPropagation(); speak(w.w); } }, "🗣"),
    ),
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
    row, revealed: false,
    els: { card, flipBtn, gradeBox },
  };
  loadExample(row, back.querySelector(".fc-ex-slot"));
}

async function submit(rating) {
  if (!current || !current.revealed) return;
  const row = current.row;
  current = null;
  const updated = await rate(row, rating);
  session.done++;
  if (rating === Rating.Again) {
    session.again++;
    queue.push({ ...row, card: updated }); // 当轮重来，用新状态
  }
  window.__updateDue?.(); // 侧栏/底栏到期徽标即时刷新
  showNext();
}
