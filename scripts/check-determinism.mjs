// check-determinism.mjs —— 确定性门禁：连跑两次 data:site，比对全部 data 产物哈希。
// 守住 architecture.md「同输入必然同输出」不变量：任何把 Math.random 之类
// 非确定性带回 08-site 的改动，都会在这里红灯，而不是先弄脏 545 个单元文件。
// 本脚本自带备份/恢复（finally 里还原 site/data），失败也不会把第二次生成结果留在工作区。
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "site", "data");
const GEN = path.join(ROOT, "scripts", "08-site.mjs");

function snapshot() {
  const files = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else files.push(path.relative(OUT, p).split(path.sep).join("/"));
    }
  })(OUT);
  files.sort();
  const h = createHash("sha256");
  for (const f of files) {
    h.update(f);
    h.update(fs.readFileSync(path.join(OUT, f)));
  }
  return h.digest("hex");
}

const run = () => execFileSync(process.execPath, [GEN, "--no-media"], { stdio: "pipe" });

// 备份当前 site/data，结束后无论成败都还原：检查脚本不该在工作区留痕
const backup = fs.mkdtempSync(path.join(os.tmpdir(), "jpstudy-det-"));
fs.cpSync(OUT, backup, { recursive: true });
let exitCode = 0;
try {
  run();
  const a = snapshot();
  run();
  const b = snapshot();
  if (a !== b) {
    console.error("✗ 非确定性：两次生成的 site/data 哈希不同");
    console.error(`  run1=${a}`);
    console.error(`  run2=${b}`);
    exitCode = 1;
  } else {
    console.log(`✓ 确定性：两次生成一致 ${a.slice(0, 12)}`);
  }
} finally {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.cpSync(backup, OUT, { recursive: true });
  fs.rmSync(backup, { recursive: true, force: true });
}
process.exitCode = exitCode;
