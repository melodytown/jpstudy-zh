import { el } from "../core/dom.js";
import { playText } from "../services/audio.js";
import { portrait } from "./mio-scene.js";
import { furiganaToRuby } from "./ruby.js";
import { saveStop } from "../storage/rail.js";

const ja = text => el("span", { class: "jp", lang: "ja", html: furiganaToRuby(text) });
const plain = text => text.replace(/\{([^|]+)\|[^}]+\}/g, "$1");
const picture = html => el("div", { class: "rail-art", html });
const note = text => el("div", { class: "small" }, text);
const pair = (...items) => el("div", { class: "rail-pair" }, items);
const roleFor = (name = "") => name.includes("澪") ? "mio" : name === "站员" ? "male" : "default";
const voice = (text, role = "default") => el("button", { class: "shop-voice", title: "朗读日文", onclick: () => playText(plain(text), { role }) }, "▶ ", ja(text));
const face = () => el("span", { class: "mio-face", html: portrait("smile") });
function cue(line, translation, name = "澪") {
  return el("div", { class: "rail-cue" }, name === "澪" ? face() : null,
    el("div", {}, el("b", { class: "small" }, name), voice(line, roleFor(name)),
      el("details", { class: "small" }, el("summary", {}, "看译文"), translation)));
}

function listening(line, translation, name) {
  return el("div", { class: "rail-audio" },
    el("button", { class: "rail-primary", onclick: () => playText(plain(line), { role: roleFor(name) }) }, "▶ 听" + name),
    el("details", {}, el("summary", {}, "看日文"), ja(line),
      el("details", { class: "small" }, el("summary", {}, "看译文"), translation)));
}


export { ja, plain, picture, note, pair, voice, face, cue, listening };

export function journeyControls(id, signal, area, status, onSave, save = saveStop) {
  let saving = false;

  function button(label, fn, cls = "ghost") {
    return el("button", { class: cls, onclick: () => { if (!saving) fn(); } }, label);
  }
  const primary = (label, fn) => button(label, fn, "rail-primary");
  const retry = message => { status.textContent = message; };
  function show(...nodes) {
    status.textContent = "";
    area.replaceChildren(...nodes.filter(node => node != null));
  }
  function ask(lines, correct, reason, next) {
    return el("div", { class: "rail-answers" }, lines.map(text => button(ja(text), () => {
      if (text === correct) next();
      else retry(reason);
    }, "shop-answer")));
  }
  async function confirm(choice) {
    if (saving) return;
    saving = true;
    try {
      const entries = await save(id, choice);
      if (!signal?.aborted) onSave(entries);
    } catch { retry("行程没能保存，请再点一次。"); }
    finally { saving = false; }
  }


  return { button, primary, retry, show, ask, confirm };
}
