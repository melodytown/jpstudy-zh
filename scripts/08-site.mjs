// 先生成并校验完整产物，再发布到 site/data 和 site/media。
import path from "node:path";
import { publishSite } from "./lib/site-publish.mjs";

const root = path.resolve(import.meta.dirname, "..");
const report = publishSite(root, { noMedia: process.argv.includes("--no-media") });
console.log(JSON.stringify(report, null, 2));
