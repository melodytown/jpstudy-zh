<div align="center">

# jpstudy

### 排好课的日语自学站——打开就从今天这一课开始

**[▶ 在线学习 → melodytown.github.io/jpstudy-zh](https://melodytown.github.io/jpstudy-zh/)**

面向中文母语者的日语自学站。**9 幕、26 篇、546 课**，从认读街头招牌到精读原版文学。

[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![no-build](https://img.shields.io/badge/build-none-important)](#快速开始)
[![offline](https://img.shields.io/badge/offline-ready-success)](#快速开始)
[![backend](https://img.shields.io/badge/backend-none-informational)](#快速开始)

</div>

---

## 这是什么

自学日语的中文母语者手里不缺词表，缺的是**顺序**：现成牌组给的是词，不是"先学哪些"；普通语料一句话带三五个没学过的词，读一句查五次词；同形异义（手紙＝信件）、汉语词可猜义这些中文母语者的偏差，通用教材完全不体现。

jpstudy 用一条**可复现的数据流水线**把公开词表/例句/音频整理成按生活场景展开的九幕课程，再以纯静态站点交付——打开就从"今天这一课"开始，每课最多 20 个新词，配有分级精读、练习和 FSRS 复习，全在一个页面里完成。无后端、无账号、离线可用，进度只存在你自己的电脑里。

## 功能亮点

- **能力护照与课程地图**展示当前阶段和下一篇目标。切换到 JLPT 考级透视，可按级别查看词汇覆盖、语法覆盖和达标课数。
- **从任务开始学**。第 001 课先读车站指示牌，再听两人问路，最后根据箭头和回答判断往哪走。第 001–090 课都有角色对话、现场材料、拼句和口头任务。第六篇跟咲去北海道见澪，遇到临时改道时，要读站牌、打电话核实门诊、转告新的发车时间。第七篇回到青叶町办摄影展，17 幅场景插画串起约老师、布展、接待和谢幕合影。后续课程从核心句型和例句切入，结合跨课精读和练习。
- **随身短语和阅读库**可从篇章直接进入。
- **旧进度兼容**沿用词条 ID 和 FSRS 调度，按已复习的词推算新课进度。旧成绩与任务记录保留在备份中。新版可导入 v1 和 v2 备份，导出 v2。

- **零生词精读**：规则 R1 检查对话和精读的词条是否已教过或在本课引入。语法手册例句及拓展短语单独提供
- **7 题型练习**：活用填空 / 助词选择 / 中译日 / 排序 / 配对 / 听音选义 / 跟读，≥70% 达标
- **3D 闪卡复习**：FSRS 四档调度，卡片背面带例句语境，到期卡与新卡 3:1 混排
- **随手可查**：发音弹窗（右键/长按查词：读音·音调·释义）、语法手册 526 条、短语手册 121 条、全局检索、阅读库点词弹义、听力库听写
- **中文母语者修正**：102 条同形异义表 + 526 条原创中文语法讲解（含反例/陷阱）
- **暖色护眼主题**：6 套配色 × 日/夜随系统，设置页一键切换
- **数据在你手里**：进度只写浏览器 IndexedDB，一键导出/导入 JSON

## 产品效果

| 首页 | 课详情 |
|---|---|
| ![首页](docs/img/home.svg) | ![课详情](docs/img/lesson.svg) |

| 3D 闪卡复习 | 短语手册 |
|---|---|
| ![复习](docs/img/review.svg) | ![短语手册](docs/img/phrases.svg) |

| 听力库 | 阅读库 · 点词弹义 |
|---|---|
| ![听力库](docs/img/listening.svg) | ![阅读库](docs/img/reading.svg) |

| 主题系统 | |
|---|---|
| ![主题系统](docs/img/themes.svg) | |

## 快速开始

### 方式一：桌面版（推荐，给不懂命令行的人）

下载 `jpstudy-setup-<version>.exe` 双击安装，或解压 `jpstudy-<version>-windows-x64.zip` 后直接跑 `jpstudy.exe`。不用装 Python、不用联网。

> Windows SmartScreen 提示"未知发布者"是预期行为（exe 未买代码签名证书）：点「更多信息 → 仍要运行」。

- 端口默认 `127.0.0.1:17321`，**端口就是进度身份**：换端口等于换一套进度（可导出/导入迁移）
- 17321 被占用时自动顺延（17322–17330），页面顶部会提示"此端口进度独立"
- 重复双击不会开第二个窗口，自动聚焦已有实例

### 方式二：本地静态服务器（改内容时更快）

克隆下来就能跑（`site/data` 与 `site/media` 已提交在仓库里）：

```bash
npm run serve        # 打开 http://localhost:8080
```

⚠️ 必须用 `http://` 打开；请**固定用 `localhost` 访问**（`localhost` 与 `127.0.0.1` 是两套独立进度）。

### 方式三：iPhone / 手机（装到主屏幕）

不用装 App、不用电脑：iPhone 的 Safari 打开 **https://melodytown.github.io/jpstudy-zh/** → 分享 → **添加到主屏幕**，之后点桌面图标进入：全屏运行；**打开过的课、听过的音频**会自动缓存，断网也能继续学（没打开过的内容需要联网）。

- 进度存在手机浏览器里，与电脑互不相通；换设备用「设置 → 导出/导入进度」迁移
- 请**用主屏图标进入**学习：Safari 标签页里是另一套独立进度
- 🗣 是系统语音（iOS 自带日语语音；不出声就到 设置 → 辅助功能 → 朗读内容 → 声音 → 日语 下载一个音色）；🔊 是真人/合成音频
- 站点由 GitHub Actions 自动发布（`.github/workflows/pages.yml`）：改完 `main` 即更新，手机端下次打开自动生效

## 学习方法

1. **词按难度分 D 排序**（含中文母语者修正：汉语词更容易、纯假名更难、同形异义 +1.0）
2. **语法点按课时均匀分配**，同一难度带内优先聚合同主题词，例句按"最早能用在哪一课"分配，再用贪心覆盖挑出能复习最多旧词的句子
3. **课程质量由机器判定**：`06-lint` 独立复算 R1–R6（零生词、螺旋复现、日负载上限…），任一不过整份课程判不合格——验收结果见 `lint-report.md`
4. **学完即复习**：点「完成本课」词自动进 FSRS 队列，3D 闪卡按记忆曲线调度

## 课程数据

| | |
|---|---|
| 单元 | **546**（五十音 1 / N5 41 / N4 49 / N3 91 / N2 161 / N1 203） |
| 词汇 | **10,645**（含读音、音调、词性、例句） |
| 例句 | **12,884**（全部零生词，带注音与中文） |
| 语法点 | **526**（全量中文讲解 + 反例） |
| 练习题 | **9,882**（7 种题型，另有五十音练习 22 题） |
| 听力练习 | **2,097**（听音选义 + 听写） |
| 生活短语 | **121**（16 个分类） |
| 发音 | 词音为 NHK/新明解发音词典录音；例句音由 VoicePeak 合成（源码版 565/12884 句），其余由系统日语语音朗读 |

## 开发

```
content/            手工内容：九幕配置、同形异义表（102 条）、语法中文讲解（526 条）、短语手册（121 条）
scripts/00–08       数据流水线（拉取 → 词表 → 活用 → 难度 → 语料 → 排课 → 验收 → 音频 → 发布）
site/               静态站点（单 index.html + hash 路由，14 视图，手写 HTML/CSS/ESM）
desktop/            桌面壳（本地 HTTP + WebView2）+ 打包脚本
```

修改页面后直接刷新即可。模块分工和页面退出时的清理约定见 [站点说明](site/SPEC.md)。运行站点无需安装 TypeScript，开发时可以用它检查 JavaScript 和 JSDoc 类型。

```bash
npm run test:modules    # 检查模块依赖、离线清单和学习规则
npm run test:pipeline   # 用小型样本验证排课、出题、翻译覆盖与发布回滚
npm ci                  # 安装类型检查工具
npm run typecheck       # 只检查，不生成文件
npm run serve           # 默认端口 8080
npm run test:stability  # 另开终端运行，需要 Playwright 和 Chromium
```

改动课程内容后再运行[数据流水线](scripts/SPEC.md)，生成物一起提交。语法例句的简体中文译文维护在 [grammar-examples-zh.json](content/grammar-examples-zh.json)，以日语原句为键。

```bash
npm run fetch        # 拉上游数据（已拉到就跳过）
npm run s0           # 数据 + R1–R6 验收 + N5 音频
npm run test:site    # 在两个临时目录生成并比对数据
npm run data:site    # 校验通过后更新 site/data 与 site/media
```

## 发布

```bash
npm run s0 && npm run data:site    # 先备好 site/data，否则 exe 里是空壳
npm run package                    # desktop/release/ 下出便携 zip + 安装包
```

本地包只带 N5 音频（约 40MB）；带 N1–N5 全量音频（约 385MB）的官方包由 CI 出——推一个 `vX.Y.Z` tag，`release.yml` 自动跑流水线 + 全量音频 + 打包并挂到 Release。安装包需要 [Inno Setup 6](https://jrsoftware.org/isinfo.php)（`winget install -e --id JRSoftware.InnoSetup`），没装时只出便携 zip。版本号唯一来源：`desktop/app.py` 的 `VERSION`。

## 许可

- 本项目代码：[MIT](LICENSE)
- 课程内容来自上游公开数据，分发须保留 `THIRD-PARTY-NOTICES.md` 署名：牌组（CC BY-NC 4.0，**只能非商业分发**）、OpenJLPT 与 kanjium（CC BY-SA 4.0）、Tatoeba（CC BY 2.0 FR）
