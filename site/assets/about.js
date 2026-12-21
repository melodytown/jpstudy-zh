// 关于（路由视图）：数据来源、许可、进度存在哪

import { el } from "./core/dom.js";
const ABOUT_HTML = `
<h1 class="page">关于</h1>
<p class="dim">给中文母语者的日语自学课程，从街头认读到文学精读。纯静态页面 + 本地数据，不需要联网、没有账号，学习进度只存在这台电脑上。</p>

<h2>里面有什么</h2>
<ul>
  <li>9 幕、26 篇、546 课（含五十音），共 10,645 个词。每课不超过 20 个新词、3 个语法点。</li>
  <li>精读句中的词表词都在本课或更早教过。随身短语和语法示例可以提前接触新词。</li>
  <li>FSRS 间隔复习（ts-fsrs），四档自评；卡片只在完成某课时入库。</li>
  <li>五十音表；单词发音为 NHK/新明解发音词典录音，例句音频由 VoicePeak 合成生成（官方安装包含 N1–N5 全量音频；从源码运行时默认只打包 N5）。</li>
  <li>没有音频的句子用 🗣 <strong>系统日语语音</strong>朗读。需要 Windows 里装了日语语音（设置 → 时间和语言 → 语言 → 添加「日本語」并勾选「语音」），否则只显示提示不发声。五十音页同理。</li>
</ul>

<h2>如何看能力护照</h2>
<p>每幕的 JLPT 和 CEFR 等级是学习目标。媒介覆盖率以本课程的相关主题词为样本，按词频加权估算，不能预测考试成绩或实际听懂的比例。</p>
<p>升级后原来的复习卡和打卡会保留。新课若所有词都已复习过，会显示推定完成。读完后点击「确认学完本课」，语法才计入考级视图。旧版成绩和生活任务随备份保留，新课单独计分。</p>
<h2>学习数据存在哪</h2>
<p>全部存在本机浏览器的 IndexedDB 里（桌面版即 WebView2 的本地存储），不上传任何地方。换电脑或重装前，在首页用「导出进度」存一份 JSON，之后「导入进度」恢复。</p>
<p class="dim small">桌面版的进度按 <code>地址:端口</code> 隔离。如果 17321 端口被别的程序占用、程序改用了备用端口，页面顶部会有提醒——那个端口上是一套独立的进度。</p>

<h2>数据来源与许可</h2>
<p>课程数据是从下面这些公开数据整理出来的，音频与例句的版权归原始作者。本项目只做非商业分发。</p>
<div class="card">
  <table class="small">
    <thead><tr><th>来源</th><th>用途</th><th>许可</th></tr></thead>
    <tbody>
      <tr><td><a href="https://github.com/5mdld/anki-jlpt-decks" target="_blank" rel="noopener">5mdld/anki-jlpt-decks</a></td><td>中文释义、音调、例句、单词与例句音频</td><td>CC BY-NC 4.0</td></tr>
      <tr><td><a href="https://github.com/evanclan/OpenJLPT" target="_blank" rel="noopener">evanclan/OpenJLPT</a></td><td>语法点、汉字表、英文释义、jmdict id</td><td>CC BY-SA 4.0</td></tr>
      <tr><td><a href="https://github.com/mifunetoshiro/kanjium" target="_blank" rel="noopener">mifunetoshiro/kanjium</a></td><td>活用表（对拍验证）、音调补缺</td><td>CC BY-SA 4.0</td></tr>
      <tr><td><a href="https://tatoeba.org" target="_blank" rel="noopener">Tatoeba</a></td><td>补充例句（日→中句对）</td><td>CC BY 2.0 FR</td></tr>
    </tbody>
  </table>
</div>
<p class="small dim">本项目自己的代码以 MIT 许可发布，见仓库 LICENSE；由上述数据生成的课程数据沿上游许可。<code>content/confusables.tsv</code>（同形异义表）与 <code>content/grammar-zh.json</code>（语法中文讲解）为本项目原创。</p>

<h2>离线打包</h2>
<p class="small dim">站点是纯 HTML/CSS/ESM，没有构建步骤。桌面版（jpstudy.exe）只是把这个目录用本地 HTTP 服务起来，再用 WebView2 窗口打开。没有 WebView2 的机器会自动改用默认浏览器。</p>
`;

export async function render(view) {
  view.append(el("div", { html: ABOUT_HTML }));
}
