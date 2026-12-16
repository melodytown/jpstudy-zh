import path from "node:path";
import { execFileSync } from "node:child_process";

// 多个工作树可以共享只读原始素材。中间结果仍写在各自的 data 目录。
export function rawDirectory(env = process.env) {
  return path.resolve(env.JPSTUDY_RAW || path.join(import.meta.dirname, "../../raw"));
}

export function readBzip2(file) {
  const opts = { maxBuffer: 512 * 1024 * 1024, encoding: "utf8", windowsHide: true };
  try {
    return execFileSync("bunzip2", ["-c", file], opts);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    // Windows 常见安装环境有 Python 而没有 bunzip2。
    const python = process.platform === "win32" ? "python" : "python3";
    return execFileSync(python, ["-c",
      "import bz2,sys;sys.stdout.buffer.write(bz2.open(sys.argv[1],'rb').read())", file], opts);
  }
}
