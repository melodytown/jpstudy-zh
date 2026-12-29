import fs from "node:fs";
import path from "node:path";
import { buildSiteData } from "./site-data.mjs";

// 剥掉牌组中用于强调的标记，确保朗读、显示和答案比较使用同一份文本。
const deBold = (_, value) => typeof value === "string" ? value.replace(/<\/?b>/g, "") : value;

export function readSource(root) {
  const read = (file, reviver) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"), reviver);
  const mediaSrc = path.join(root, "public/media");
  const packaged = fs.existsSync(mediaSrc);
  const mediaDir = packaged ? mediaSrc : path.join(root, "site/media");
  // 从全量切回单级音频时，public/media 可能仍有旧文件。只发布本批清单和实际文件的交集。
  const manifest = path.join(mediaDir, "manifest.json");
  const wanted = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, "utf8")) : null;
  const entries = fs.existsSync(mediaDir) ? fs.readdirSync(mediaDir, { withFileTypes: true }) : [];
  const media = new Set(entries.filter(e => e.isFile() && e.name !== "manifest.json"
    && (!wanted || Object.hasOwn(wanted, e.name))).map(e => e.name));
  const ttsAudioPath = path.join(root, "site/data/tts-audio.json");
  const ttsAudio = fs.existsSync(ttsAudioPath) ? JSON.parse(fs.readFileSync(ttsAudioPath, "utf8")) : null;
  const source = {
    stages: read("content/curriculum-stages.json").stages,
    missions: Object.assign({}, ...["first-act", "market", "coast", "aoba", "radio"].map(name => "content/" + name + "-missions.json")
      .filter(file => fs.existsSync(path.join(root, file))).map(file => read(file))),
    words: read("data/words.json", deBold), units: read("data/units.json", deBold),
    grammar: read("data/grammar.json", deBold), grammarZh: read("content/grammar-zh.json"),
    examplesZh: read("content/grammar-examples-zh.json"), phrases: read("content/phrases.json"), media, ttsAudio,
  };
  return { source, mediaSrc: packaged ? mediaSrc : null };
}

export function writeSiteData(root, out) {
  const { source, mediaSrc } = readSource(root);
  const { files, report } = buildSiteData(source);
  fs.mkdirSync(path.join(out, "units"), { recursive: true });
  let unitBytes = 0;
  for (const [name, data] of files) {
    const target = path.join(out, name);
    if (name === "phrases.json") {
      fs.writeFileSync(target, JSON.stringify(data, null, 2) + "\n");
      continue;
    }
    const json = JSON.stringify(data);
    fs.writeFileSync(target, json);
    if (name.startsWith("units/")) unitBytes += Buffer.byteLength(json);
  }
  report.wordsLite = (fs.statSync(path.join(out, "words-lite.json")).size / 1024 / 1024).toFixed(1) + "MB";
  report.unitJsonAvgKB = +(unitBytes / report.units / 1024).toFixed(1);
  return { report, mediaSrc, media: source.media };
}

// 先在同一文件系统中生成完毕，再替换目录。失败时按相反次序恢复原目录。
export function publishSite(root, { noMedia = false } = {}) {
  const site = path.join(root, "site");
  fs.mkdirSync(site, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(site, ".publish-"));
  const undo = [];
  let keep = false;
  try {
    const { report, mediaSrc, media } = writeSiteData(root, path.join(tmp, "data"));
    const copyMedia = !noMedia && !!mediaSrc;
    if (copyMedia) {
      const dest = path.join(tmp, "media");
      fs.mkdirSync(dest);
      for (const file of media) fs.copyFileSync(path.join(mediaSrc, file), path.join(dest, file));
      const manifest = path.join(mediaSrc, "manifest.json");
      if (fs.existsSync(manifest)) fs.copyFileSync(manifest, path.join(dest, "manifest.json"));
    }
    for (const name of (copyMedia ? ["media", "data"] : ["data"])) {
      const dest = path.join(site, name);
      const backup = path.join(tmp, "old-" + name);
      const fresh = path.join(tmp, name);
      if (fs.existsSync(dest)) {
        fs.renameSync(dest, backup);
        undo.push(() => fs.renameSync(backup, dest));
      }
      fs.renameSync(fresh, dest);
      undo.push(() => fs.renameSync(dest, fresh));
    }
    return { ...report, mediaCopied: copyMedia };
  } catch (error) {
    const failures = [];
    for (const restore of undo.reverse()) {
      try { restore(); } catch (e) { failures.push(e); }
    }
    if (failures.length) {
      keep = true;
      throw new AggregateError([error, ...failures], `恢复失败，备份保留在 ${tmp}`);
    }
    throw error;
  } finally {
    if (!keep) fs.rmSync(tmp, { recursive: true, force: true });
  }
}
