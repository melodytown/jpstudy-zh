// 首页（路由视图）：start-card（自动定位下一课）+ 打卡印章卡 + hero-row（每日一词 / 课程地图）+ 探索胶囊
// 版式 1:1 对齐参考站 home 页
import { el, getJSON, toast, speak, playAudio } from "./lib.js";
import { stats, completedUnits, unitProgress, exportProgress, importProgress, NEW_PER_SESSION, checkinState, checkinToday } from "./srs.js";

const LEVEL_NAME = { N5: "N5 · 入门", N4: "N4 · 基础", N3: "N3 · 中级", N2: "N2 · 中上", N1: "N1 · 高级" };

// 每日一词：按日期确定性选取（一天一词，不刷新不变）
function wordOfTheDay(words) {
  const today = new Date().toISOString().slice(0, 10);
  let h = 2166136261 >>> 0;
  for (const c of today) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return words[(h >>> 0) % words.length];
}

export async function render(view) {
  const [index, done, st, prog, wordsLite, ci] = await Promise.all([
    getJSON("data/index.json"), completedUnits(), stats(), unitProgress(), getJSON("data/words-lite.json"), checkinState(),
  ]);
  const next = index.find((u) => !done.has(u.id)) ?? index[0];
  view.textContent = "";
  view.classList.add("home-view"); // 首页铺满视口，三模块放大

  // —— start-card：继续学习 ——
  const dueTotal = st.due + Math.min(st.fresh, NEW_PER_SESSION); // 与侧栏徽标同口径
  const start = el("div", { class: "start-card card" },
    el("div", { class: "kicker" }, "つづきから · 继续学习"),
    el("h1", { class: "page" }, `${next.id} · ${(next.g.join(" / ") || "词汇课").slice(0, 30)}`),
    el("div", { class: "dim" },
      `已学 ${done.size}/${index.length} 课 · 卡片 ${st.total} 张（待复习 ${st.due} / 未学 ${st.fresh}）`),
    el("div", { class: "row", style: "margin-top:16px" },
      el("a", { class: "btn primary", href: `#/unit/${next.id}` }, "开始学 →"),
      el("a", { class: "btn", href: "#/review" }, `去复习${dueTotal ? `（${dueTotal}）` : ""}`),
      el("a", { class: "btn", href: "#/kana" }, "五十音"),
    ),
  );
  view.append(start);

  // —— 打卡栏目：印章卡（手动 + 完成一课自动盖章）——
  view.append(stampCard(ci));

  // —— hero-row：每日一词 + 课程地图 ——
  const w = wordOfTheDay(wordsLite);
  const wort = el("div", { class: "wort-card card" },
    el("div", { class: "kicker" }, "每日一词 · 今日のことば"),
    el("div", { class: "wbig jp" }, w.w),
    el("div", { class: "wread" }, [w.r, w.p].filter(Boolean).join(" · ")),
    el("div", { class: "wzh" }, w.z),
    el("div", { class: "row", style: "margin-top:12px" },
      w.a
        ? el("button", { class: "play", onclick: () => playAudio(w.a) }, "▶")
        : el("button", { class: "play", onclick: () => speak(w.w) }, "🗣"),
      el("button", { class: "play", onclick: () => speak(w.r || w.w, { rate: 0.6 }) }, "🐢"),
    ),
  );

  const map = el("div", { class: "map-card card" },
    el("div", { class: "kicker" }, "课程地图 · コースマップ"),
    el("div", { class: "map-total jp" }, `${done.size} / ${index.length}`),
    el("div", { class: "dim small" }, "已完成课时 · 点行进入课程页"),
  );
  for (const level of ["N5", "N4", "N3", "N2", "N1"]) {
    const us = index.filter((u) => u.level === level);
    if (!us.length) continue;
    const finished = us.filter((u) => done.has(u.id)).length;
    const passed = us.filter((u) => prog.get(u.id)?.passed).length;
    map.append(el("a", { class: "map-row", href: "#/units" },
      el("span", { class: "ml" }, LEVEL_NAME[level]),
      el("span", { class: "mbar" }, el("i", { style: `width:${Math.round((finished / us.length) * 100)}%` })),
      el("span", { class: "mc" }, `${finished}/${us.length}`),
      passed ? el("span", { class: "badge ok" }, `达标 ${passed}`) : null,
    ));
  }
  view.append(el("div", { class: "hero-row" }, wort, map));

  // —— 探索胶囊 ——
  view.append(el("div", { class: "explore-row" },
    el("a", { class: "explore-chip", href: "#/units" }, "全部课程"),
    el("a", { class: "explore-chip", href: "#/review" }, "复习"),
    el("a", { class: "explore-chip", href: "#/kana" }, "五十音"),
    el("a", { class: "explore-chip", href: "#/about" }, "关于"),
    el("button", { class: "explore-chip", onclick: () => backup() }, "导出进度"),
    el("button", { class: "explore-chip", onclick: () => restore() }, "导入进度"),
  ));
}

/** 打卡栏目 · 印章卡：朱印连续天数 + 本周 7 格印章 + 盖章按钮 */
function stampCard(ci) {
  const weekCount = ci.week.filter((d) => d.done).length;
  const cells = ci.week.map((d) => el("div", { class: `sc-cell${d.done ? "" : d.isToday ? " today" : " todo"}` },
    el("div", { class: "seal" }, d.done ? "✓" : d.isToday ? "今" : "·"),
    el("div", { class: "wd" }, d.label),
  ));

  const btn = el("button", { class: `sc-stamp-btn${ci.today ? " done" : ""}` }, ci.today ? "✓\n已打卡" : "盖章\n打卡");
  const card = el("div", { class: "stamp-card card" },
    el("div", { class: "sc-left" },
      el("div", { class: "kicker" }, "打卡 · スタンプ"),
      el("div", { class: "sc-hanko" },
        el("div", { class: "d" }, String(ci.streak)),
        el("div", { class: "t" }, "連続"),
      ),
      el("div", { class: "dim small" }, `连续打卡 ${ci.streak} 天 · 最长 ${ci.longest} 天`),
    ),
    el("div", { class: "sc-mid" },
      el("div", { class: "kicker" }, "本周印章 · 今週のスタンプ"),
      el("div", { class: "sc-week" }, cells),
      el("div", { class: "dim small" },
        `本周已集 ${weekCount} 枚 · 本月 ${ci.monthCount} 天 · 累计 ${ci.total} 天`),
    ),
    el("div", { class: "sc-right" },
      btn,
      el("div", { class: "dim small" }, ci.today ? "今天也在坚持，真棒" : "完成一课自动盖章，也可手动打卡"),
    ),
  );
  if (!ci.today) btn.addEventListener("click", async () => {
    await checkinToday(false);
    toast(`今日已打卡，连续 ${ci.streak + 1} 天`);
    card.replaceWith(stampCard(await checkinState()));
  });
  else btn.disabled = true;
  return card;
}

async function backup() {
  const text = await exportProgress();
  const blob = new Blob([text], { type: "application/json" });
  const a = el("a", { href: URL.createObjectURL(blob), download: `jpstudy-${new Date().toISOString().slice(0, 10)}.json` });
  a.click();
  toast("已导出");
}

function restore() {
  const input = el("input", { type: "file", accept: "application/json" });
  input.addEventListener("change", async () => {
    const f = input.files[0];
    if (!f) return;
    try {
      const n = await importProgress(await f.text());
      toast(`导入 ${n} 张卡片`);
      setTimeout(() => location.reload(), 800);
    } catch (e) {
      alert(`导入失败：${e.message}`);
    }
  });
  input.click();
}
