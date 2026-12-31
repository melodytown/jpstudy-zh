import { el, toast } from "../core/dom.js";
import { dayStr } from "../core/date.js";
import { exportProgress } from "../storage/snapshot.js";

/** @param {AbortSignal} [signal] */
export function backupButtons(signal, className = "") {
  return [
    el("button", { class: className, onclick: backup }, "导出进度"),
    el("button", { class: className, onclick: () => restore(signal) }, "导入进度"),
  ];
}

async function backup() {
  try {
    const blob = new Blob([await exportProgress()], { type: "application/json" });
    const href = URL.createObjectURL(blob);
    const link = el("a", { href, download: "jpstudy-" + dayStr() + ".json" });
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    toast("已导出");
  } catch (error) {
    alert("导出失败：" + error.message);
  }
}

export function reloadAfterSave(signal, delay) {
  if (signal?.aborted) return;
  const timer = setTimeout(() => location.reload(), delay);
  signal?.addEventListener("abort", () => clearTimeout(timer), { once: true });
}

function restore(signal) {
  const input = el("input", { type: "file", accept: "application/json" });
  input.addEventListener("change", async () => {
    const f = input.files[0];
    if (!f) return;
    try {
      const { importProgress } = await import("../storage/backup.js");
      const n = await importProgress(await f.text());
      if (signal?.aborted) return;
      toast(`导入 ${n} 张卡片`);
      reloadAfterSave(signal, 800);
    } catch (e) {
      if (!signal?.aborted) alert(`导入失败：${e.message}`);
    }
  }, { once: true });
  input.click();
}
