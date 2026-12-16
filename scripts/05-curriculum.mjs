// 排课入口。词表和语料只读取一次，规则与计算见 lib/curriculum.mjs。
import fs from "node:fs";
import path from "node:path";
import { buildCurriculum } from "./lib/curriculum.mjs";

const DATA = path.resolve(import.meta.dirname, "../data");
const read = name => JSON.parse(fs.readFileSync(path.join(DATA, name), "utf8"));
const extra = fs.existsSync(path.join(DATA, "corpus-extra.json")) ? read("corpus-extra.json") : [];
const { units, report } = buildCurriculum(read("words.json"), read("grammar.json"), extra);

fs.writeFileSync(path.join(DATA, "units.json"), JSON.stringify(units));
fs.writeFileSync(path.join(DATA, "report-05-curriculum.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));