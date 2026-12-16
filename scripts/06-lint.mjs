// 根据实际排课结果验收，报告写完后用退出码反映总判定。
import fs from "node:fs";
import path from "node:path";
import { evaluateCurriculum } from "./lib/curriculum-lint.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "data");
const read = file => JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8"));
const summary = evaluateCurriculum(read("words.json"), read("grammar.json"), read("units.json"));
const R = summary.rules;

const lines = [];
lines.push("# 课程进阶合理性报告（R1–R6）", "");
lines.push(`**总判定：${summary.verdict}**`, "");
lines.push(`课程规模：${summary.curriculum.units} 单元 · ${summary.curriculum.words} 词 · ${summary.curriculum.sentences} 句`, "");
lines.push("| 规则 | 目标 | 实测 | 结果 |", "|---|---|---|---|");
for (const [k, r] of Object.entries(R)) {
  lines.push(`| ${k} ${r.name} | ${r.target} | ${typeof r.actual === "number" && r.total != null ? `${r.actual}/${r.total}` : r.actual} | ${r.pass ? "✅" : "❌"} |`);
}
lines.push("");
if (R.R1.samples?.length) { lines.push("## R1 违例样例", ""); for (const s of R.R1.samples) lines.push(`- ${s}`); lines.push(""); }
if (R.R2.over && Object.values(R.R2.over).some((a) => a.length)) { lines.push("## R2 超限", "", "```", JSON.stringify(R.R2.over), "```", ""); }
if (R.R3.missing.length) lines.push("未安排的语法点 " + R.R3.missing.join("、"), "");
if (R.R3.unknown.length) lines.push("未知的语法点 " + R.R3.unknown.join("、"), "");
if (R.R4.sampleGaps?.length) {
  lines.push("## R4 螺旋复现：测算与上限", "");
  lines.push(`- 实测 ${R.R4.actual}`);
  lines.push(`- 未复现 ${R.R4.breakdown.无复现} 个词，其中「一次都没被排进任何课」${R.R4.breakdown.其中一次没被排进任何课} 个、「只在教它的那一课出现」${R.R4.breakdown.只在教它的那一课出现} 个`);
  lines.push(`- ${R.R4.note}`, "");
  lines.push("无复现的词（样例）：", "", R.R4.sampleGaps.join("、"), "");
}
lines.push("## R5 句长趋势", "", "| 级别 | 前 1/3 中位 | 后 1/3 中位 | 差 |", "|---|---|---|---|");
for (const [lv, v] of Object.entries(R.R5.byLevel)) lines.push(`| ${lv} | ${v.firstThirdMedian} | ${v.lastThirdMedian} | ${v.delta > 0 ? "+" : ""}${v.delta} |`);
lines.push("");
lines.push("## R6 复习预算峰值", "", "```json", JSON.stringify(R.R6.peak, null, 1), "```");

fs.writeFileSync(path.join(DATA, "lint-report.json"), JSON.stringify(summary, null, 2));
fs.writeFileSync(path.join(ROOT, "lint-report.md"), lines.join("\n"));
console.log(lines.join("\n"));
if (summary.verdict !== "PASS") process.exitCode = 1;
