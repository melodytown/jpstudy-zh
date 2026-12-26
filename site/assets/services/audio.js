import { getJSON } from "../core/resources.js";
import { speak } from "./tts.js";

/** @type {HTMLAudioElement | null} */
let audioEl = null;
let sequenceToken = 0;

/** @typedef {{ items?: Record<string, string>, roles?: Record<string, Record<string, string>> }} TtsAudioRegistry */
/** @type {TtsAudioRegistry | null} */
let ttsAudio = null;
/** @type {Promise<TtsAudioRegistry | null> | null} */
let ttsLoading = null;

/** 预加载内置 Kokoro 语音映射表（只请求一次；离线或无此文件时静默降级为系统语音）。 */
export function ensureTtsAudio() {
  if (ttsAudio) return Promise.resolve(ttsAudio);
  if (ttsLoading) return ttsLoading;
  if (typeof fetch !== "function") return Promise.resolve(null);
  ttsLoading = getJSON("data/tts-audio.json")
    .then((data) => {
      ttsAudio = data && typeof data === "object" ? data : { items: {}, roles: {} };
      return ttsAudio;
    })
    .catch(() => null)
    .finally(() => { ttsLoading = null; });
  return ttsLoading;
}

/** @param {string} text @param {string} [role] */
export function audioForText(text, role = "default") {
  if (!text || !ttsAudio) return null;
  const key = String(text).trim();
  if (!key) return null;
  if (role && role !== "default") {
    const byRole = ttsAudio.roles?.[role]?.[key];
    if (byRole) return byRole;
  }
  return ttsAudio.items?.[key] ?? null;
}

/** @param {string} text @param {string} [role] */
export function hasAudioForText(text, role = "default") {
  return Boolean(audioForText(text, role));
}

function getAudioElement() {
  if (!audioEl) audioEl = new Audio();
  return audioEl;
}

/** @param {string | null | undefined} file @param {{rate?: number}} [options] */
export function playAudio(file, { rate = 1 } = {}) {
  if (!file) return false;
  sequenceToken++;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  const el = getAudioElement();
  el.onended = null;
  el.onerror = null;
  el.pause();
  el.src = `media/${file}`;
  el.currentTime = 0;
  el.playbackRate = rate;
  el.play().catch(() => {});
  return true;
}

/** 依次播放多条音频（用于完整对话播放）。 @param {string[]} files @param {{rate?: number, gapMs?: number}} [options] */
export function playAudioSequence(files, { rate = 1, gapMs = 280 } = {}) {
  const list = files.filter(Boolean);
  if (!list.length) return false;
  const token = ++sequenceToken;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  const el = getAudioElement();
  let idx = 0;

  const next = () => {
    if (token !== sequenceToken || idx >= list.length) return;
    el.pause();
    el.src = `media/${list[idx++]}`;
    el.currentTime = 0;
    el.playbackRate = rate;
    el.onended = () => {
      if (token !== sequenceToken) return;
      if (idx < list.length) setTimeout(next, gapMs);
    };
    el.onerror = () => {
      if (token !== sequenceToken) return;
      if (idx < list.length) next();
    };
    el.play().catch(() => {});
  };
  next();
  return true;
}

/**
 * 统一朗读入口：优先显式音频，其次内置 Kokoro 语音表，最后退回系统语音。
 * @param {string} text
 * @param {{audio?: string | null, rate?: number, role?: string}} [options]
 */
export function playText(text, { audio = null, rate, role = "default" } = {}) {
  const file = audio || audioForText(text, role);
  if (file) return playAudio(file, { rate: rate ?? 1 });
  return speak(text, { rate });
}

export function stopPlayback() {
  sequenceToken++;
  if (audioEl) {
    audioEl.onended = null;
    audioEl.onerror = null;
    audioEl.pause();
  }
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}
