// 只按课号选入口，避免为了判断归属而下载全部剧情和插画。
// scripts/test-modules.mjs 用原始剧情表逐课校验这些边界。
export function sceneFor(id) {
  const n = Number(id.slice(1));
  if (n <= 20) return "mio";
  if (n <= 31) return "market";
  if (n <= 35) return "rail";
  if (n <= 41) return "coast";
  if (n <= 57) return "aoba";
  if (n <= 73) return "north";
  if (n <= 90) return "exhibit";
  if (n <= 135) return "radio";
  return null;
}
