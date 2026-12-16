import { el } from "../core/dom.js";
import { playAudio } from "../services/audio.js";
import { speak } from "../services/tts.js";

export function audioBtn(file) {
  if (!file) return el("span");
  return el("button", { class: "play", title: "播放", onclick: () => playAudio(file) }, "🔊");
}

/** @typedef {{w: string, r?: string, a?: string | null}} SpokenWord */

/** @param {SpokenWord} word */
export function playWord(word) {
  if (word.a) playAudio(word.a);
  else speak(word.r || word.w);
}

/** @param {SpokenWord} word */
export function wordButton(word) {
  return el("button", {
    class: "play", title: word.a ? "播放单词录音" : "系统语音朗读单词",
    onclick: (e) => { e.stopPropagation(); playWord(word); },
  }, word.a ? "▶" : "🗣");
}

/** @param {string} text */
export function slowButton(text) {
  return el("button", {
    class: "play", title: "慢速",
    onclick: (e) => { e.stopPropagation(); speak(text, { rate: 0.6 }); },
  }, "🐢");
}
