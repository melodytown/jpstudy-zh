import { el } from "../core/dom.js";
import { stopPlayback } from "../services/audio.js";

// 两段课堂拟音用相同的雨滴节奏。第二段减弱雨声，让木门铰链的摩擦声露出来。
function renderRain(buffer, quiet, doorOnly) {
  const pcm = buffer.getChannelData(0);
  const rate = buffer.sampleRate;
  let seed = 114, low = 0, drop = 0, phase = 0;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < pcm.length; i++) {
    const t = i / rate;
    const noise = random() * 2 - 1;
    low += 0.18 * (noise - low);
    if (random() < 32 / rate) drop = random();
    drop *= Math.exp(-95 / rate);
    const rain = (low + noise * .12 + drop * noise * .7) * (quiet ? .065 : .34);
    const u = t - .76;
    const creak = Math.max(0, Math.min(1, u * 18, (.86 - u) * 6));
    phase += Math.PI * 2 * (390 + 93 * Math.sin(u * 6) + 12 * Math.sin(u * 51)) / rate;
    const hinge = creak * (.68 + .32 * Math.sin(u * 92)) *
      (Math.sin(phase) + .34 * Math.sin(phase * 2.02) + .23 * noise);
    const latch = u > 0 ? Math.exp(-50 * u) * (noise + Math.sin(u * 1100)) : 0;
    pcm[i] = ((doorOnly ? 0 : rain) + (quiet ? .14 : 0) * (hinge + latch)) * Math.min(1, t * 18, (buffer.duration - t) * 12);
  }
}

export function teaSounds(signal, doorOnly = false) {
  let context, playing;
  const status = el("div", { class: "small dim", role: "status" });
  const stop = () => {
    if (playing) {
      playing.onended = null;
      playing.stop();
      playing = null;
    }
    status.textContent = "";
  };
  const play = async (quiet, label) => {
    stop();
    stopPlayback();
    try {
      context ??= new AudioContext();
      await context.resume();
      if (signal.aborted || !panel.isConnected) return;
      stop();
      const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
      renderRain(buffer, quiet, doorOnly);
      playing = context.createBufferSource();
      playing.buffer = buffer;
      playing.connect(context.destination);
      status.textContent = "正在播放 · " + label;
      playing.onended = () => {
        playing = null;
        status.textContent = "已听完 · " + label;
      };
      playing.start();
    } catch {
      status.textContent = doorOnly ? "无法播放。门闩轻响后，木门吱呀一声打开。" : "无法播放，请展开下方的文字记录。";
    }
  };
  const panel = doorOnly ? el("div", { class: "tea-sounds" },
    el("button", { class: "ghost", onclick: () => play(true, "三秒门响") }, "▶ 三秒门响 · 拟音"), status)
    : el("div", { class: "tea-sounds" },
    el("div", { class: "small" }, "现场拟音 · 每段 3 秒"),
    el("div", { class: "rail-pair" }, ["最初", "十分钟后"].map((label, i) =>
      el("button", { class: "ghost", onclick: () => play(i === 1, label) }, "▶ " + label))),
    status, el("details", { class: "small" }, el("summary", {}, "看收音记录"),
      "最初，密集的雨点打在窗上。十分钟后，雨声渐轻，能辨出一声门闩轻响和一阵吱呀声。"));
  signal.addEventListener("abort", () => { stop(); context?.close(); }, { once: true });
  return { panel, stop };
}
