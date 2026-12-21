---
id: pipeline
type: module-design
title: 数据流水线（scripts/）
status: active
parent: jpstudy-architecture
references: [ingest, curriculum, curriculum-lint, text-libs]
---

# 数据流水线

把 `raw/` 与 `content/` 变成站点能直接消费的 JSON，并给出课程是否合格的判定。纯 node ESM，除内置 `node:sqlite` 外没有第三方依赖。

## 边界

- 读：`raw/`（仅 `00-fetch.sh` 联网）、`content/`、`data/`（自己上一阶段的产物）。
- 写：`data/`、`public/media/`、`lint-report.md`、`site/data/`、`site/media/`。
- 不读、不改 `site/` 的页面代码；不动 `content/`。

## 阶段契约

各阶段之间的唯一接口是 `data/` 下的文件：

| 阶段 | 产出 | 说明 |
|---|---|---|
| `00-fetch.sh` | `raw/` + `raw/SOURCES.json` | 浅克隆三仓，记录 commit 与日期，保证可复现 |
| `01-words` | `words.json`、`report-01-words.json` | 牌组词条 + 自带例句（`ingest`） |
| `02-enrich` | `grammar.json`、`kanji.json`，回填 `words.json` 的英文义/`jmdictId`/级别 | `ingest` |
| `03-conjugate` | `report-03-conjugate.json` | 活用器对拍，不改数据（`text-libs`） |
| `04-difficulty` | `words.json` 加 `difficulty`/`stage`/`confusable` | `curriculum` |
| `04b-corpus` | `corpus-extra.json` | Tatoeba 补例句（`curriculum`） |
| `05-curriculum` | `units.json` | 排课 + 例句归位（`curriculum`） |
| `06-lint` | `lint-report.json`、`lint-report.md` | R1–R6 判定（`curriculum-lint`） |
| `07-media` | `public/media/` + `manifest.json` | 按 stage 复制音频（`ingest`） |
| `08-site` | `site/data/*` + `site/media/` | 发布产物（见下） |

一个阶段可以被单独重跑（`npm run 04` 等），前提是上游 `data/` 还在。`npm run s0` = 数据 + 验收 + 音频；`npm run data:site` = 生成站点数据。

## 本地验证

`npm run test:pipeline` 使用临时样本并检查随仓库发布的课程数据，无需拉取上游仓库。已有原始素材时，可将环境变量 `JPSTUDY_RAW` 指向包含牌组、OpenJLPT、kanjium 和 Tatoeba 的目录。生成阶段只读该目录，中间结果仍写入当前工作树。默认读取当前项目的 `raw/`。`04b` 优先用 bunzip2 解压，找不到命令时使用 Python 3 的 bz2 模块。

`lib/curriculum.mjs` 将首教单元分配、候选句筛选、例句分配与报告计算分开。`lib/curriculum-lint.mjs` 从实际课程独立核查六项规则。`npm run lint` 会先保存报告，如有规则未通过则返回非零退出码。

## 发布产物

`08-site` 调用 `lib/site-validate.mjs` 检查编号、引用和中文内容，`lib/lesson-practice.mjs` 根据对话或语法例句生成情境题，`lib/site-drills.mjs` 负责常规题，`lib/site-data.mjs` 复用每课的出题结果来生成页面、听力库和统计。`lib/site-publish.mjs` 在临时目录写完完整产物再替换现有目录。替换出错时按反序还原，若系统阻止还原则保留备份并报告路径。

- `curriculum-stages.json` — 能力阶段、篇章、等级映射、随身短语关联与生活任务
- `index.json` — 课程目录（`id`、`chapterId`、`scene`、`keyLine`、`wordIds`、级别、语法点、词数、句数、首词），首页与上下课导航用
- `units/uNNN.json` — 单元页包含 `lesson`（N5 对话与任务）或 `focus`（N4 至 N1 核心例句），以及`grammar`（含中文讲解）、`words`、`sentences`（ruby 已切好）、`drills`（7 种题型）；`audio` 字段只会出现实际打包了的文件（见 `ingest`）
- `words-lite.json` — 查词用精简词表（含 `u` 首教单元、`a` 已过滤音频、`rank` 词频排名、`topics` 场景标签）
- `grammar.json` — 语法手册（去重后全部语法点，含中文讲解、例句译文与首教单元）
- `listening.json` — 听力库练习（每单元最多 2 题选择和 2 题听写）
- `phrases.json` — 短语手册（手工内容 `content/phrases.json` 原样发布）
- `kana.json` — 五十音表数据
- `media/` — 按本批清单复制实际存在的音频。缺少 `public/media/` 时沿用站点已有音频。`--no-media` 跳过音频目录替换。

站点字段名就是接口定义；改字段等于改 `site` 的契约，两边同一改动里一起改。

## 可复现性

不写真实时间戳：`06-lint` 的报告时间固定为 epoch（`new Date(0)`），所以同输入重跑得到逐字节相同的 `lint-report.md`。上游身份只由 `raw/SOURCES.json` 的 commit 记录，不靠"某天拉到的版本"。

`08-site` 以题面内容为哈希种子打乱选项（`hashSeed` 和 `shuffleWith`）。`npm run test:site` 在两个独立的临时目录生成数据，按相对路径排序后比较文件名和内容的哈希。两次产物不同则返回失败。校验期间预览站点保持可用。
