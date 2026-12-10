---
id: site
type: module-design
title: 静态学习站（site/）
status: active
parent: jpstudy-architecture
references: [pipeline, desktop]
---

# 静态学习站

纯静态页面集合：读完发布好的 JSON，就在浏览器里完成学习与复习。没有服务器逻辑、没有构建步骤、没有前端框架——手写 HTML/CSS/ESM，改文件刷新即生效。

## 页面（SPA：单 `index.html` + hash 路由，壳与视图分离）

外壳：236px 侧栏（10 导航 + 到期徽标 + 词性/音调图例）+ 940px 居中主区 + 移动端底部 tabbar 与「更多」抽屉；另有全局发音弹窗（长按/右键查词）。

| 路由 | 视图 | 内容 |
|---|---|---|
| `#/` | home.js | start-card（自动定位下一课）+ 每日一词 + 课程地图 + 探索胶囊；导出/导入进度 |
| `#/units` | units.js | 课程总览：级别折叠块 + 单元卡（进度胶囊） |
| `#/unit/:id` | unit.js | 课详情：导语 → 词汇表（四列；朗读列为「词/例句」双轨播放组：有录音放录音，无录音退系统语音，0.5× 慢速恒为系统语音）→ 精读 → 语法 → 提示 → 生活任务 → 7 题型练习（≥70% 达标）→ 底部导航 |
| `#/review` | review.js | FSRS 复习：3D 闪卡（正面词/音调，背面释义+例句语境），键盘空格翻卡、1–4 评分；到期卡与新卡 3:1 混排（每轮≤10 新卡） |
| `#/grammar(/:id)` | grammar.js | 语法手册：526 条手风琴 + 过滤 + 收藏星 + 深链 |
| `#/phrases` | phrases.js | 短语手册：16 分类生活短语 + 过滤 + 逐句朗读 |
| `#/search` | search.js | 全局检索：词/语法/单元，150ms 防抖 |
| `#/reading` | reading.js | 阅读库：按课分级读本 + 点词弹义气泡 |
| `#/listening` | listening.js | 听力库：听音选义 + 听写（字符级 diff） |
| `#/favorites` | favorites.js | 收藏：星标语法（localStorage） |
| `#/settings` | settings.js | 设置：朗读语速/音色、导出/导入、清空进度 |
| `#/kana` | kana.js | 五十音表：清音/浊音/半浊音/拗音 × 平/片假名，点击朗读 |
| `#/about` | about.js | 关于：数据来源与许可、进度存在哪、桌面版的端口说明 |
| `#/chat` | （占位） | AI 对话暂缓（产品决策 D3） |

旧页面 `unit.html` 等保留为重定向兜底（书签不失效）。

## 边界

- 只读 `site/data/*.json` 与 `site/media/*`（字段契约见 `pipeline` 的“发布产物”）；不请求任何外部服务，不读 `data/`。字体从 Google Fonts 在线加载，离线自动回退系统字体。
- 进度只写浏览器 IndexedDB，**不落任何文件、不发网络请求**。
- 必须用 `http://` 打开（`file://` 下 `fetch` JSON 会失败）。桌面版就是为这件事存在的。
- **进度按 origin 隔离**：`localhost` 与 `127.0.0.1` 是两套进度，开发时固定用 `npm run serve` 打印的地址访问。
- SPA 内视图共用外壳与模块缓存，但跨视图的持久状态只有 IndexedDB 与 localStorage；刷新即重置内存态。
- 站点不知道自己是「桌面版」还是「静态服务器」：只请求一次 `__jpstudy`，拿不到就当普通站点（那是 `python -m http.server` 的场景）。

## 进度模型

- IndexedDB `jpstudy`，三个 store：`cards`（按词 id）、`units`（完成/评分/任务打卡，`progress:`、`task:` 前缀键）、`logs`（评分流水）。
- **卡片只在点“完成本课”时入库**，一次一批该课的新词。不预灌 10645 张，否则新卡队列会淹掉复习。
- 复习队列 = 到期卡（不含未学新卡）+ 最多 10 张新卡，按 3:1 混排；评 `Again` 的卡用新状态当轮重推，不进下一轮。侧栏徽标与复习页“剩余”同口径实时同步。
- 练习成绩写 `progress:` 键（最好分/次数/≥70% 达标）；生活任务打卡写 `task:` 键。
- 卡片 id 就是词 id，所以跨设备/重装后导入 JSON 能直接对上。
- 小型偏好存 localStorage：`grammarOpen`、`kanaScript`、`ttsRate`、`ttsVoice`、`lhBest`、`favGrammar`、`phaseOpen:*`。

## 呈现约定

- 注音来自流水线切好的 `ruby` 段；纯假名句由 `08-site` 用整句兜底，前端统一按 ruby 渲染。
- 语法在课内是正文分区（带中文讲解/反例），全量 526 条另有独立语法手册按需查；两处同源于 `grammar.json`。
- 课内顺序即学习顺序：导语 → 词 → 句 → 语法 → 提示 → 生活任务 → 练习。
- 桌面版跑在备用端口时（`/__jpstudy` 的 `primary: false`），`lib.js` 在页顶插一条横幅说明「此端口进度独立」，其余行为不变。横幅按需出现，静态服务器部署时完全不存在。
- **两种发声要分清**：录音（音频文件）vs 系统日语语音（`lib.js` 的 `speak()`，语速/音色可在设置页调）。标记体系按位置分两套：**词表朗读列**是「词/例句」双轨播放组——扬声器图标＝词、气泡图标＝例句，**彩色＝有录音**（词音来自 NHK/新明解发音词典录音；例句音由 VoicePeak 合成，仅 871 / 10645 首例句有、约 8%），**灰色＝无录音、退系统语音朗读**，每轨 0.6× 慢速恒为系统语音；**精读行及其余页面**沿用旧标记：🔊＝录音、🗣＝系统语音、🐢＝慢速（0.6×）。`speak()` 的契约分三种状态：**语音表已就绪且有 ja 语音**→按选中音色朗读；**已就绪或已确认拿不到语音表（`voicesGaveUp()`）但无 ja 语音**→返回 false 并弹 `TTS_HINT`，**不能静默失败**——按钮点了没反应比没有按钮更糟；**语音表尚未加载完（Safari/iOS 异步）**→用 `lang=ja-JP` 兑底照常朗读、返回 true，绝不因空语音表误报「未装」。配套约定：`TTS_HINT` 按平台给安装路径（Windows/macOS/iPadOS 各不同，iPad 伪装 Mac UA 用 `maxTouchPoints` 识别）；iOS 首次 `speak()` 必须同步发生在用户手势内，模块加载时用首次触摸静默解锁，且所有朗读按钮都直达点击；`voicesReady()`/`voicesGaveUp()`/`onVoicesReady()` 是读语音表状态的唯一入口，界面文案不得直接用 `getVoices()` 下结论。
- 发音弹窗（长按/右键查词）只在正文区取词，按钮/输入框不劫持；查表拿读音与音调核，查不到就只给发音。
