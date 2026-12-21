// 沿用已有键名和编码，避免更新后丢失本机设置。
function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function readJSON(key) {
  const value = read(key);
  try { return value == null ? null : JSON.parse(value); } catch { return null; }
}

export const preferences = {
  theme: () => read("theme") ?? "warm-paper",
  setTheme: (theme) => localStorage.setItem("theme", theme),
  speechVoice: () => read("ttsVoice"),
  setSpeechVoice: (voice) => localStorage.setItem("ttsVoice", voice),
  speechRate: () => Number(read("ttsRate")) || 0.9,
  setSpeechRate: (rate) => localStorage.setItem("ttsRate", String(rate)),
  kanaDay() {
    const day = Number(read("kanaDay"));
    return Number.isInteger(day) ? Math.min(3, Math.max(1, day)) : 1;
  },
  setKanaDay: (day) => localStorage.setItem("kanaDay", String(day)),
  levelOpen(level) {
    const value = read(`phaseOpen:${level}`);
    return value == null ? null : value === "1";
  },
  setLevelOpen: (level, open) => localStorage.setItem(`phaseOpen:${level}`, open ? "1" : "0"),
  goalRoute: () => read("goalRoute") ?? "all",
  setGoalRoute: (id) => localStorage.setItem("goalRoute", id),
  favorites() {
    const ids = readJSON("favGrammar");
    return Array.isArray(ids) ? ids : [];
  },
  setFavorites: (ids) => localStorage.setItem("favGrammar", JSON.stringify(ids)),
  bestScores() {
    const scores = readJSON("lhBest:v2");
    return scores && typeof scores === "object" && !Array.isArray(scores) ? scores : {};
  },
  setBestScores: (scores) => localStorage.setItem("lhBest:v2", JSON.stringify(scores)),
};
