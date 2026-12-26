import { el } from "../core/dom.js";
import { audioForText, playAudio, playText } from "../services/audio.js";

export function audioBtn(file) {
  if (!file) return el("span");
  return el("button", { class: "play", title: "播放语音", onclick: () => playAudio(file) }, "🔊");
}

/** @typedef {{w: string, r?: string, a?: string | null}} SpokenWord */

/** @param {SpokenWord} word */
export function playWord(word) {
  const text = word.r || word.w;
  const file = word.a || audioForText(word.w) || audioForText(text);
  playText(text, { audio: file });
}

/** @param {SpokenWord} word */
export function wordButton(word) {
  const file = word.a || audioForText(word.w) || audioForText(word.r || word.w);
  return el("button", {
    class: "play", title: file ? "播放单词语音" : "系统语音朗读单词",
    onclick: (e) => { e.stopPropagation(); playWord(word); },
  }, file ? "▶" : "🗣");
}

/** @param {string} text @param {string | null} [audio] */
export function slowButton(text, audio = null) {
  return el("button", {
    class: "play", title: "慢速朗读",
    onclick: (e) => {
      e.stopPropagation();
      const file = audio || audioForText(text);
      playText(text, { audio: file, rate: file ? 0.7 : 0.6 });
    },
  }, "🐢");
}
