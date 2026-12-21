// 排课入口。词表和语料只读取一次，规则与计算见 lib/curriculum.mjs。
import fs from "node:fs";
import path from "node:path";
import { buildCurriculum, chapterMap } from "./lib/curriculum.mjs";

const DATA = path.resolve(import.meta.dirname, "../data");
const read = name => JSON.parse(fs.readFileSync(path.join(DATA, name), "utf8"));
const extra = fs.existsSync(path.join(DATA, "corpus-extra.json")) ? read("corpus-extra.json") : [];
const grammar = read("grammar.json");
const { stages } = read("../content/curriculum-stages.json");
const chapters = chapterMap(stages, grammar, read("../content/phrases.json"));
const starter = read("../content/starter-lessons.json");
const n4LessonsPath = path.join(DATA, "../content/n4-lessons.json");
const n4Lessons = fs.existsSync(n4LessonsPath) ? JSON.parse(fs.readFileSync(n4LessonsPath, "utf8")) : null;
const { units, report } = buildCurriculum(read("words.json"), grammar, extra, chapters, starter, n4Lessons);

// N4 的任务按核心语法关联，调换课序时整组移动。已升级为完整情境对话课的单元自带任务。
const tasks = read("../content/n4-tasks.json");
for (const u of units.filter(u => u.level === "N4")) {
  if (u.lesson) continue;
  const task = tasks[u.grammar[0]];
  if (!task?.title || !task.task) throw Error(u.id + " 缺少 N4 任务 " + u.grammar[0]);
  u.scenario = task;
}

fs.writeFileSync(path.join(DATA, "units.json"), JSON.stringify(units));
fs.writeFileSync(path.join(DATA, "report-05-curriculum.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
