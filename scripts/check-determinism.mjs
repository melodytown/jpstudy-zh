// 两轮生成均在独立临时目录中进行，预览站点可照常访问。
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { writeSiteData } from "./lib/site-publish.mjs";

function snapshot(root, out) {
  writeSiteData(root, out);
  const hash = createHash("sha256");
  const entries = fs.readdirSync(out, { recursive: true, withFileTypes: true });
  const names = entries.filter(e => e.isFile()).map(e =>
    path.relative(out, path.join(e.parentPath, e.name)).split(path.sep).join("/")).sort();
  for (const name of names) {
    hash.update(name);
    hash.update(fs.readFileSync(path.join(out, name)));
  }
  return hash.digest("hex");
}

export function checkDeterminism(root) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "jpstudy-det-"));
  try {
    const a = snapshot(root, path.join(tmp, "first"));
    const b = snapshot(root, path.join(tmp, "second"));
    if (a !== b) throw new Error(`两次生成结果不同，分别为 ${a} 和 ${b}`);
    return a;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const hash = checkDeterminism(path.resolve(import.meta.dirname, ".."));
  console.log("✓ 两次生成一致 " + hash.slice(0, 12));
}
