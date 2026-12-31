<div align="center">

# jpstudy · 日语自学站

**日常日语，一站就够了**

面向中文母语者的零构建、可离线日语自学应用。从五十音与街头站牌出发，一路精读至日语原著。

**9 幕 · 26 篇 · 546 课 · 10,645 词 · 12,884 句零生词例句**

**[开始在线学习](https://melodytown.github.io/jpstudy-zh/)**　·　[从五十音开始](https://melodytown.github.io/jpstudy-zh/#/unit/u000)　·　[九幕课程地图](https://melodytown.github.io/jpstudy-zh/#/units)　·　[青叶町街区](https://melodytown.github.io/jpstudy-zh/#/aoba)　·　[下载桌面版](https://github.com/melodytown/jpstudy-zh/releases)

[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![version](https://img.shields.io/badge/desktop-v0.4.5-blue)](desktop/app.py)
[![no-build](https://img.shields.io/badge/build-none-important)](#快速开始)
[![offline](https://img.shields.io/badge/offline-ready-success)](#快速开始)
[![backend](https://img.shields.io/badge/backend-none-informational)](#快速开始)

</div>

---

**jpstudy** 是一套专为中文母语者设计的开源日语自学系统：无需注册、无后端、无前端构建步骤，打开即学；学习记录、FSRS 复习进度、打卡印章与故事选择全部保存在当前浏览器（IndexedDB），支持随时导出/导入 JSON 备份（导出 v2，向下兼容导入 v1 备份）。

- **第 000–135 课（N5 至 N3 进阶）**：全剧情情境互动课。先看现场材料与独立插画、听角色对话，再拼句与开口回应，并在青叶町街区与个人公寓留下你的选择。
- **第 136–545 课（N3–N1）**：从核心语法、反例拆解与例句切入分级精读，所有例句严格通过机器验收（**0 生词**），覆盖日常、文娱、职场、社论与文学语域。

---

## 核心特色与界面体验

### 青叶手账桌 × 7 套日夜主题
- 默认采用**「青叶手账」**视觉系统：暖灰点阵纸底、墨水蓝主舞台、奶油黄 3D 按压键帽、每日朱印打卡卡与 26 枚篇章御朱印集章册。
- 内置 **6 套经典暖色护眼配色**（暖纸 / 米茶 / 栗棕 / 绯梅 / 抹茶 / 紫阳），自动跟随系统日间/夜间模式切换。

### 双层分组居中滑轨导航
- **宽屏桌面端（`> 1180px`）**：采用顶部居中的**双层分组滑轨**（主滑轨 `首页 / 学习 / 复习 / 手册 / 我的` 与二级子滑轨同行并排），配备液态弹性拉伸滑块、磁吸悬停幽灵轨、待复习徽标实时同步及滚动磨砂吸顶微缩；释放传统侧栏宽度，主区拓宽至 `1240px` 并与顶栏对齐。
- **中等屏与窄屏 / 移动端（`<= 900px`）**：底部升级为大尺寸触控双层悬浮滑轨，切换页面时不打断连续浏览，支持操作者随时**下滑收起 / 底部上滑呼出**（或点击顶栏当前页标签切换），彻底避免正文阅读被遮挡。

### 完整学习闭环
- **能力护照与双视角地图**：首页聚合下一课入口、每日打卡、每日一词、能力护照与御朱印集章墙；课程地图支持在「九幕剧情视角」与「JLPT N5–N1 考级透视」之间一键切换。
- **七种互动练习**：涵盖活用填空、助词选择、中译日、词块排序、图文/语义配对、听音选义与跟读，正确率达 `70%` 即达标。
- **FSRS 3D 闪卡复习**：点击「完成本课」后新词自动入库，按 FSRS 记忆曲线调度；正面展示词汇与音调核、翻面查看释义与语境例句，四档评分（支持键盘快捷键），到期卡与新卡按 `3∶1` 混排。
- **中文母语者专属辅助**：内置 **102 条中日同形异义防坑提示**、**526 条全中文语法讲解（含接续与反例）**、**121 条 16 分类生活短语**、**2,099 条听力训练**、分级精读点词弹义，以及正文任意位置**右键 / 长按查读音与音调核**。

---

## 九幕学习路线

| 幕次 | 阶段 | 对应 JLPT | 课时范围 | 学习重心与代表场景 |
| :---: | :--- | :---: | :---: | :--- |
| 第一幕 | **破音入场** · 街頭デビュー | N5 启蒙 | `u000–u020` | 五十音发音表、车站认读与问路、约电影与看房（「駅」「時」印） |
| 第二幕 | **独行旅人** · ひとり旅 | N5 达标 | `u021–u041` | 商店街点餐购物退换、手账记账与七日海岸电车行程（「食」「旅」印） |
| 第三幕 | **街角住民** · 街の暮らし | N4 达标 | `u042–u090` | 青叶町街区与个人公寓、夏夜茶会、北海道临时改道与摄影展（「縁」「医」「礼」印） |
| 第四幕 | **情绪捕手** · 本音とニュアンス | N3 进阶 | `u091–u135` | 青叶町电台，从合影背后的笑声追到茶屋门响，核实传言并播出两期节目 |
| 第五幕 | **城市立足** · ひとり立ち | N3 达标 | `u136–u181` | 租房契约、窗口手续、维权协商与表达立场 |
| 第六幕 | **文娱自由** · 字幕なしの世界 | N2 进阶 | `u182–u261` | 动漫/游戏对白、网络语境与长篇叙事耐力 |
| 第七幕 | **职场通行** · ビジネスと社会 | N2 达标 | `u262–u342` | 商务邮件、会议汇报、经济科技与公共议题 |
| 第八幕 | **深度思辨** · 教養と表現 | N1 达标 | `u343–u442` | 严密逻辑、新闻社论、专业表达与近义修辞 |
| 第九幕 | **母语殿堂** · ことばの極み | N1 满级 | `u443–u545` | 文言余韵、四季细描、俗谚典故与语域自由切换 |

---

## 精选情境互动课 · 第 063–135 课

第 063–135 课每课均配有独立开场插画。点击下方任意插画即可直接试学，或从篇章标题进入完整剧情线：

### [北海道 · 临时改道](https://melodytown.github.io/jpstudy-zh/#/aoba/detour)　`u063–u073`

咲临出门时不太舒服，你们需要查早班车、打电话确认门诊，再赶去车站和澪会合。你在第 068 课选乘的班次会影响[第 071 课](https://melodytown.github.io/jpstudy-zh/#/unit/u071)的临时通知换算。

| [063 · 挑选客房](https://melodytown.github.io/jpstudy-zh/#/unit/u063) | [068 · 查早班车](https://melodytown.github.io/jpstudy-zh/#/unit/u068) | [073 · 车站送别](https://melodytown.github.io/jpstudy-zh/#/unit/u073) |
|:---:|:---:|:---:|
| [![酒店柜台摆着 201 和 202 两把钥匙](docs/img/u063.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u063) | [![去医院的巴士驶入车站](docs/img/u068.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u068) | [![澪在北口和东口之间挥手送行](docs/img/u073.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u073) |

### [青叶町摄影展](https://melodytown.github.io/jpstudy-zh/#/aoba/exhibit)　`u074–u090`

回到青叶町，咲准备把北海道旅拍办成摄影展。你将用敬语邀约老师看样片、为来宾指路并张罗谢幕合影；第 078 课拍下的景物会真实挂在[第 084 课的展墙](https://melodytown.github.io/jpstudy-zh/#/unit/u084)上。

| [078 · 雨中取景](https://melodytown.github.io/jpstudy-zh/#/unit/u078) | [088 · 给来宾指路](https://melodytown.github.io/jpstudy-zh/#/unit/u088) | [090 · 谢幕合影](https://melodytown.github.io/jpstudy-zh/#/unit/u090) |
|:---:|:---:|:---:|
| [![雨中的红桥和河岸，近处架着相机](docs/img/u078.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u078) | [![从车站走到正门或侧门的路线图](docs/img/u088.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u088) | [![澪、老师和咲举着感谢牌合影](docs/img/u090.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u090) |

**篇末八步御朱印挑战**：学完篇章后可挑战 [第六篇「医」印](https://melodytown.github.io/jpstudy-zh/#/challenge/c06) 与 [第七篇「礼」印](https://melodytown.github.io/jpstudy-zh/#/challenge/c07)（各含两套轮换故事，先听线索判断现场，再拼句与独立表达，答错可直达对应课复习）。剧情选择统一保存在[我的公寓](https://melodytown.github.io/jpstudy-zh/#/aoba/home)。

### [青叶町电台 · 照片里听不见的声音](https://melodytown.github.io/jpstudy-zh/#/aoba/radio)　`u091–u112`

从摄影展最后一张合影开始，听澪那句没说完的话，给她写封私信。再和咲排一出短剧、核实来信，选一张采访卡，为第一期节目写三句片头。播出后可在[公寓](https://melodytown.github.io/jpstudy-zh/#/aoba/home)回听，或挑战[第八篇「心」印](https://melodytown.github.io/jpstudy-zh/#/challenge/c08)的两则故事。详见[第四幕规划](docs/act-4.md)。

| 091 · 窗边的合影 | 092 · 澪的半句话 | 093 · 第一台相机 |
|:---:|:---:|:---:|
| ![相册里的谢幕合影](docs/img/u091.png) | ![澪发来一条说到一半的消息](docs/img/u092.png) | ![咲在红桥前拿着第一台相机](docs/img/u093.png) |
| **094 · 老师的便签** | **095 · 照片下的两条短评** | **096 · 给澪的私信** |
| ![老师在窗边留下拍照建议](docs/img/u094.png) | ![比较两条留言的语气](docs/img/u095.png) | ![澪和咲在收音机旁](docs/img/u096.png) |
| **100 · 九点的约定** | **108 · 采访咲的三个问题** | **112 · 第一次亮起播出灯** |
| [![迟到半小时的搭档](docs/img/u100.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u100) | [![三张采访卡](docs/img/u108.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u108) | [![澪和咲在话筒旁](docs/img/u112.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u112) |

### [木之叶茶屋 · 最后一声门响](https://melodytown.github.io/jpstudy-zh/#/aoba/tea)　`u113–u135`

第一期结束，一位常客留言说「もう、あの音は聞けないね」。回茶屋对照雨中的两段收音，再读窗边和门边的信。谁说了什么？哪一句只是猜测？把你想问的问题写进公寓里的采访便签。

| 113 · 雨中的茶屋 | 117 · 两封来信 | 122 · 停在半句的录音 |
|:---:|:---:|:---:|
| [![咲撑伞来到茶屋](docs/img/u113.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u113) | [![窗边与门边的来信](docs/img/u117.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u117) | [![澪暂停了录音](docs/img/u122.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u122) |

店主打来电话时，你正要重听那段留言。把电话和录音放在一起，找出传言里多出来的那一步。选一段店主同意使用的声音，给第二期节目收尾，再去[公寓](https://melodytown.github.io/jpstudy-zh/#/aoba/home)重听，或挑战[「語」印](https://melodytown.github.io/jpstudy-zh/#/challenge/c09)。

| 128 · 回电与后半句 | 132 · 三秒钟的许可 | 135 · 门换了，茶还在 |
|:---:|:---:|:---:|
| [![店主打来电话](docs/img/u128.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u128) | [![在门响与招呼之间选一段](docs/img/u132.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u132) | [![第二期节目开播](docs/img/u135.png)](https://melodytown.github.io/jpstudy-zh/#/unit/u135) |

---

## 课程数据与科学排课

课程排布并非人工拍脑袋，而是由离线数据流水线按中文母语者难度模型生成，并经 `06-lint` 独立复算 **R1–R6 门禁规则**（零生词、单课负载上限、语法零重复/零倒退、螺旋复现率 `82.5% ≥ 80%`、句长递进、每日复习峰值 `21.1 min ≤ 25 min`），完整验收报告见 [lint-report.md](lint-report.md)。

| 指标 | 规模 | 说明 |
| :--- | :--- | :--- |
| **课程单元** | **546 课** | 五十音 1 / N5 41 / N4 49 / N3 91 / N2 161 / N1 203 |
| **词表词汇** | **10,645 词** | 含假名读音、音调核、词性、难度分与例句 |
| **精读例句** | **12,884 句** | 100% 零生词，全部带 ruby 注音与简体中文译文 |
| **语法讲解** | **526 条** | 全量中文讲解、接续方式、易错点与反例 |
| **互动练习** | **9,488 道单元练习** | 7 种题型，另有五十音专项练习 22 题和篇末挑战 280 题（含轮换故事） |
| **听力训练** | **2,099 条** | 听音选义 + 字符级 diff 听写 |
| **随身手册** | **121 短语 · 102 同形异义** | 16 类生活短语 + 中日同形异义辨析 |
| **语音朗读** | **真人词音 + 合成/系统语音** | 词音采用 NHK / 新明解发音词典录音；例句优先播放随站 VoicePeak 音频，其余平滑回退系统日语语音 |

---

## 快速开始

### 方式一：在线使用 / 手机主屏 PWA（零安装）
直接打开 **[https://melodytown.github.io/jpstudy-zh/](https://melodytown.github.io/jpstudy-zh/)** 即可学习。
- **iPhone / iPad**：用 Safari 打开上述网址 → 分享 → **添加到主屏幕**，即可全屏运行；打开过的课程与听过的音频会自动离线缓存（`Service Worker`）。
- 进度存在当前浏览器中，请固定通过主屏图标进入（与 Safari 普通标签页进度相互独立）；换设备前在「设置」中导出/导入进度。
- 如系统日语语音未出声，iOS 请前往「设置 → 辅助功能 → 朗读内容 → 声音 → 日语」下载一个日语声音。

### 方式二：Windows 桌面版（离线免环境）
在 [Releases](https://github.com/melodytown/jpstudy-zh/releases) 下载 `jpstudy-setup-<version>.exe` 安装，或解压便携版 `jpstudy-<version>-windows-x64.zip` 运行 `jpstudy.exe`（基于本地 HTTP + WebView2，无需 Python、无需联网）。
- 默认监听 `127.0.0.1:17321`（**端口即进度身份**；端口被占用时顺延 `17322–17330` 并在顶部提示，重复启动会自动聚焦已有窗口）。
- Windows SmartScreen 提示“未知发布者”为未签名可执行文件的正常提示，点「更多信息 → 仍要运行」即可。

### 方式三：本地开发预览（改完刷新即生效）
仓库已包含可直接运行的 `site/data` 与 `site/media`，克隆后启动静态服务即可：

```bash
npm run serve        # 启动本地无缓存开发服务：http://localhost:8080
```

> 必须通过 `http://` 打开，并请固定使用 `localhost` 访问（`localhost` 与 `127.0.0.1` 的 IndexedDB 进度相互独立）。

---

## 项目结构与开发

```text
content/            人工维护原创内容：九幕配置、剧情任务、同形异义表（102）、语法讲解（526）、短语（121）
scripts/00–08       无第三方依赖的数据流水线（拉取 → 词表 → 活用 → 难度 → 语料 → 排课 → R1–R6 验收 → 音频 → 发布）
site/               零构建纯静态 SPA（index.html + hash 路由 + 手写 CSS/ESM，含双层滑轨导航组件 nav-rail.js）
desktop/            Windows 桌面壳（本地 HTTP + WebView2）与 Inno Setup 打包脚本
```

更多架构与契约文档见：[architecture.md](architecture.md) · [site/SPEC.md](site/SPEC.md) · [content/SPEC.md](content/SPEC.md) · [scripts/SPEC.md](scripts/SPEC.md)。

### 常用开发与验证命令

```bash
npm run test:modules    # 检查模块边界、离线清单（sw.js）与学习/剧情规则
npm run test:pipeline   # 用小型样本验证排课、出题、翻译覆盖与发布回滚
npm ci                  # 安装类型检查和在线版打包依赖（本地运行无需安装）
npm run typecheck       # 基于 jsconfig.json 检查 site/assets/ 的 JS 与 JSDoc 类型
npm run serve           # 启动本地无缓存开发服务（默认 8080 端口）
npm run test:stability  # 端到端浏览器稳定性回归（需另开终端及 Playwright/Chromium）
npm run build:pages     # 由 site/ 生成 dist/，仅发布在线版时需要
npm run test:pages      # 检查打包版离线使用、进度和手机冷启动（需 Playwright/Chromium）
```

手机性能测试使用临时浏览器和本地 gzip 服务，模拟 390 × 844 屏幕、150 毫秒延迟、1.6 Mbps 下行和 4 倍 CPU 降速。每页冷启动三次，从导航开始计到首页学习卡片或课文底部导航进入 DOM 后的下一帧。测速时屏蔽外部字体，另有独立用例验证字体请求阻塞时仍能学习。可用 `node scripts/test-pages.mjs <旧版静态站点目录> 3` 对照测试。

### 重建课程数据与桌面打包

修改 `content/` 下的课程或译文（语法例句译文维护在 [content/grammar-examples-zh.json](content/grammar-examples-zh.json)）后，运行流水线并一起提交生成物：

```bash
npm run fetch        # 拉取上游词典与语料（已有则跳过）
npm run s0           # 生成数据 + R1–R6 验收 + N5 音频
npm run test:site    # 双目录确定性比对校验
npm run data:site    # 校验通过后发布到 site/data 与 site/media
```

本地构建 Windows 便携版 / 安装包（版本号唯一来源为 [desktop/app.py](desktop/app.py) 的 `VERSION`）：

```bash
npm run s0 && npm run data:site
npm run package      # 输出到 desktop/release/（安装 Inno Setup 6 可额外生成安装程序）
```

> 本地打包默认仅含 N5 音频（约 40MB）；推送 `vX.Y.Z` tag 后，GitHub Actions（[.github/workflows/release.yml](.github/workflows/release.yml)）会自动构建含 N1–N5 全量音频（约 385MB）的官方安装包并发布到 Release。`main` 分支更新 `site/` 时，[.github/workflows/pages.yml](.github/workflows/pages.yml) 会自动部署 GitHub Pages。

---

## 许可与致谢

- 本项目源码采用 [MIT License](LICENSE)。
- 课程与词典内容整理自公开上游数据，二次分发须保留 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) 署名：核心牌组（CC BY-NC 4.0，**仅限非商业分发**）、OpenJLPT 与 kanjium（CC BY-SA 4.0）、Tatoeba（CC BY 2.0 FR）。
